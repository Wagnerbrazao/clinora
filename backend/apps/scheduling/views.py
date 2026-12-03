from datetime import date

from django.shortcuts import get_object_or_404
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.commercial.models import PatientPackage
from apps.core.permissions import require
from apps.core.views import TenantMixin, TenantViewSet, crud_permissions
from apps.patients.models import Patient

from . import services
from .models import Appointment, Professional, Service, WaitlistEntry
from .serializers import (
    AppointmentCreateSerializer, AppointmentSerializer, ProfessionalSerializer, RescheduleSerializer, ServiceSerializer,
    StatusSerializer, WaitlistSerializer,
)


class ProfessionalViewSet(TenantViewSet):
    queryset = Professional.objects.all()
    serializer_class = ProfessionalSerializer
    required_permissions = crud_permissions("agenda:read", "settings:manage")


class ServiceViewSet(TenantViewSet):
    queryset = Service.objects.all()
    serializer_class = ServiceSerializer
    required_permissions = crud_permissions("agenda:read", "settings:manage")


class AppointmentViewSet(TenantMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Agenda. Criação e mudanças passam pelos serviços de domínio (conflitos, estados, auditoria)."""

    queryset = Appointment.objects.select_related("patient", "professional", "service")
    serializer_class = AppointmentSerializer
    required_permissions = {"list": "agenda:read", "retrieve": "agenda:read", "create": "agenda:write"}
    filterset_fields = ["professional", "patient", "status"]

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get("from"):
            qs = qs.filter(starts_at__gte=p["from"])
        if p.get("to"):
            qs = qs.filter(starts_at__lte=p["to"])
        return qs

    def _get(self, model, pk):
        return get_object_or_404(model, pk=pk, clinic=self.clinic) if pk else None

    def create(self, request):
        s = AppointmentCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        appt = services.create_appointment(
            self.clinic,
            patient=self._get(Patient, d["patient"]),
            professional=self._get(Professional, d["professional"]),
            service=self._get(Service, d.get("service")),
            package=self._get(PatientPackage, d.get("package")),
            starts_at=d["starts_at"], duration_min=d.get("duration_min"), type=d["type"],
            price_cents=d.get("price_cents"), notes=d["notes"], room=d["room"],
            actor=services.Actor(request.user),
        )
        return Response(AppointmentSerializer(appt).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    @require("agenda:write")
    def reschedule(self, request, pk=None):
        s = RescheduleSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        appt = services.reschedule(self.get_object(), s.validated_data["starts_at"],
                                   professional=self._get(Professional, s.validated_data.get("professional")),
                                   actor=services.Actor(request.user))
        return Response(AppointmentSerializer(appt).data)

    @action(detail=True, methods=["post"], url_path="status")
    @require("agenda:write")
    def set_status(self, request, pk=None):
        s = StatusSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        appt = services.change_status(self.get_object(), s.validated_data["status"], actor=services.Actor(request.user), room=s.validated_data.get("room"))
        return Response(AppointmentSerializer(appt).data)

    @action(detail=False)
    @require("agenda:read")
    def slots(self, request):
        prof = self._get(Professional, request.query_params.get("professional"))
        day = date.fromisoformat(request.query_params.get("date"))
        duration = int(request.query_params.get("duration_min", 30))
        return Response([s.isoformat() for s in services.available_slots(self.clinic, prof, day, duration)])

    # ── Recepção / painel de chamadas ──
    @action(detail=False)
    @require("agenda:read")
    def reception(self, request):
        board = services.reception_board(self.clinic)
        return Response({k: AppointmentSerializer(v, many=True).data for k, v in board.items()})

    @action(detail=False)
    @require("agenda:read")
    def panel(self, request):
        return Response(services.call_panel(self.clinic))


class WaitlistViewSet(TenantViewSet):
    queryset = WaitlistEntry.objects.select_related("patient", "professional", "service").filter(status=WaitlistEntry.Status.OPEN)
    serializer_class = WaitlistSerializer
    required_permissions = crud_permissions("agenda:read", "agenda:write")
    http_method_names = ["get", "post", "patch", "delete"]

    def perform_destroy(self, instance):
        instance.status = WaitlistEntry.Status.CANCELED
        instance.save(update_fields=["status"])
