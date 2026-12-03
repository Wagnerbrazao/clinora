from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.core.models import AuditLog

from .models import Clinic, User


class MeSerializer(serializers.ModelSerializer):
    permissions = serializers.ListField(read_only=True)
    clinic = serializers.SerializerMethodField()
    professional_id = serializers.SerializerMethodField()
    has_pin = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "name", "email", "role", "permissions", "clinic", "professional_id", "has_pin"]

    def get_clinic(self, u):
        return {"id": u.clinic_id, "name": u.clinic.name, "slug": u.clinic.slug} if u.clinic else None

    def get_professional_id(self, u):
        return getattr(getattr(u, "professional", None), "id", None)

    def get_has_pin(self, u):
        return bool(u.pin_hash)


class LoginSerializer(TokenObtainPairSerializer):
    """Login por e-mail/senha; devolve tokens + dados do usuário."""

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = MeSerializer(self.user).data
        return data


class SignupSerializer(serializers.Serializer):
    clinic_name = serializers.CharField(min_length=2)
    name = serializers.CharField(min_length=2)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=6, write_only=True)
    phone = serializers.CharField(required=False, allow_blank=True)


class PinSerializer(serializers.Serializer):
    pin = serializers.RegexField(r"^\d{4,6}$")


class ClinicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Clinic
        fields = ["id", "name", "slug", "document", "phone", "email", "address", "opening_hour", "closing_hour", "working_days", "ai_settings", "created_at"]
        read_only_fields = ["id", "slug", "created_at"]

    def validate_ai_settings(self, value):
        if any(v not in ("auto", "approval", "off") for v in value.values()):
            raise serializers.ValidationError("Use auto, approval ou off")
        return value


class MemberSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6, required=False)
    permissions = serializers.ListField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "email", "role", "is_active", "permission_overrides", "permissions", "password", "date_joined"]
        read_only_fields = ["id", "date_joined"]


class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.name", default=None)

    class Meta:
        model = AuditLog
        fields = ["id", "actor", "user_name", "action", "entity", "entity_id", "data", "created_at"]
