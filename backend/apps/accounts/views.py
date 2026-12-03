import secrets

from rest_framework import mixins, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.core.audit import audit
from apps.core.models import AuditLog
from apps.core.permissions import PERMISSIONS, ROLE_PERMISSIONS, HasClinicPermission
from apps.core.views import TenantReadOnlyViewSet

from . import services
from .models import User
from .serializers import (
    AuditLogSerializer, ClinicSerializer, LoginSerializer, MeSerializer, MemberSerializer, PinSerializer, SignupSerializer,
)


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


@api_view(["POST"])
@permission_classes([AllowAny])
def signup(request):
    s = SignupSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    user = services.signup(**s.validated_data)
    refresh = RefreshToken.for_user(user)
    return Response({"access": str(refresh.access_token), "refresh": str(refresh), "user": MeSerializer(user).data}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(MeSerializer(request.user).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def set_pin(request):
    s = PinSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    request.user.set_pin(s.validated_data["pin"])
    request.user.save(update_fields=["pin_hash"])
    audit(request.user.clinic, "set_pin", "User", request.user.id, user=request.user)
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def permission_catalog(request):
    return Response({"permissions": PERMISSIONS, "roles": ROLE_PERMISSIONS})


class ClinicView(APIView):
    """Dados e configurações da clínica (inclui autonomia da IA)."""

    permission_classes = [HasClinicPermission]
    required_permissions = {"get": None, "patch": "settings:manage"}

    def get(self, request):
        return Response(ClinicSerializer(request.user.clinic).data)

    def patch(self, request):
        s = ClinicSerializer(request.user.clinic, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        audit(request.user.clinic, "update", "Clinic", request.user.clinic_id, user=request.user, data=request.data)
        return Response(s.data)


class MemberViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Equipe: cargos e ajustes de permissão por pessoa."""

    serializer_class = MemberSerializer
    permission_classes = [HasClinicPermission]
    required_permissions = "users:manage"

    def get_queryset(self):
        return User.objects.filter(clinic=self.request.user.clinic).order_by("name")

    def create(self, request, *args, **kwargs):
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        user = services.create_member(request.user.clinic, request.user, name=d["name"], email=d["email"], password=d.get("password") or secrets.token_urlsafe(10), role=d["role"])
        return Response(MemberSerializer(user).data, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        password = serializer.validated_data.pop("password", None)
        user = serializer.save()
        if password:
            user.set_password(password)
            user.save(update_fields=["password"])
        audit(self.request.user.clinic, "update", "User", user.id, user=self.request.user)


class AuditLogViewSet(TenantReadOnlyViewSet):
    queryset = AuditLog.objects.select_related("user")
    serializer_class = AuditLogSerializer
    required_permissions = "audit:read"
    filterset_fields = ["actor", "entity", "entity_id"]
