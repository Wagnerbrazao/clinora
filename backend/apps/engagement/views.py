from datetime import date

from django.shortcuts import get_object_or_404
from rest_framework import mixins, viewsets
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from apps.accounts.models import Clinic
from apps.core.permissions import require
from apps.core.views import TenantMixin, TenantViewSet, crud_permissions
from apps.patients.models import Patient
from apps.scheduling import services as scheduling
from apps.scheduling.models import Appointment, Professional, Service

from . import services
from .models import FormResponse, FormTemplate, SurveyResponse
from .serializers import FormResponseSerializer, FormTemplateSerializer, SurveySerializer


class FormTemplateViewSet(TenantViewSet):
    queryset = FormTemplate.objects.all()
    serializer_class = FormTemplateSerializer
    required_permissions = crud_permissions("patients:read", "forms:manage")

    @action(detail=True, methods=["post"])
    @require("forms:manage")
    def send(self, request, pk=None):
        patient = get_object_or_404(Patient, pk=request.data.get("patient"), clinic=self.clinic)
        appt = get_object_or_404(Appointment, pk=request.data["appointment"], clinic=self.clinic) if request.data.get("appointment") else None
        resp = services.send_form(self.get_object(), patient, appt)
        data = FormResponseSerializer(resp).data
        data["url"] = services.public_url(f"/formulario/{resp.token}")
        return Response(data, status=201)


class FormResponseViewSet(TenantMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = FormResponse.objects.select_related("template", "patient")
    serializer_class = FormResponseSerializer
    required_permissions = "patients:read"
    filterset_fields = ["patient", "appointment"]


class SurveyViewSet(TenantMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = SurveyResponse.objects.select_related("patient", "professional")
    serializer_class = SurveySerializer
    required_permissions = "commercial:read"

    @action(detail=False)
    def nps(self, request):
        return Response(services.nps(self.clinic))


# ── Páginas públicas (sem login) ───────────────────────────


class PublicThrottle(AnonRateThrottle):
    rate = "60/min"


@api_view(["GET"])
@permission_classes([AllowAny])
@throttle_classes([PublicThrottle])
def public_clinic(request, slug):
    clinic = get_object_or_404(Clinic, slug=slug)
    return Response({
        "name": clinic.name, "address": clinic.address, "phone": clinic.phone, "working_days": clinic.working_days,
        "services": [{"id": s.id, "name": s.name, "duration_min": s.duration_min, "price_cents": s.price_cents}
                     for s in Service.objects.filter(clinic=clinic, active=True)],
        "professionals": [{"id": p.id, "name": p.name, "specialty": p.specialty}
                          for p in Professional.objects.filter(clinic=clinic, active=True)],
    })


@api_view(["GET"])
@permission_classes([AllowAny])
@throttle_classes([PublicThrottle])
def public_slots(request, slug):
    clinic = get_object_or_404(Clinic, slug=slug)
    prof = get_object_or_404(Professional, pk=request.query_params.get("professional"), clinic=clinic, active=True)
    service = Service.objects.filter(pk=request.query_params.get("service"), clinic=clinic).first()
    slots = scheduling.available_slots(clinic, prof, date.fromisoformat(request.query_params["date"]), service.duration_min if service else 30)
    return Response([s.isoformat() for s in slots])


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([PublicThrottle])
def public_book(request, slug):
    from rest_framework import serializers

    class BookSerializer(serializers.Serializer):
        name = serializers.CharField(min_length=2)
        phone = serializers.CharField(min_length=8)
        email = serializers.EmailField(required=False, allow_blank=True, default="")
        professional = serializers.IntegerField()
        service = serializers.IntegerField(required=False, allow_null=True)
        starts_at = serializers.DateTimeField()

    clinic = get_object_or_404(Clinic, slug=slug)
    s = BookSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    d = s.validated_data
    appt = services.book_online(
        clinic, name=d["name"], phone=d["phone"], email=d["email"],
        professional=get_object_or_404(Professional, pk=d["professional"], clinic=clinic, active=True),
        service=Service.objects.filter(pk=d.get("service"), clinic=clinic).first(), starts_at=d["starts_at"],
    )
    return Response({"id": appt.id, "starts_at": appt.starts_at, "professional": appt.professional.name}, status=201)


def _client_ip(request):
    return (request.META.get("HTTP_X_FORWARDED_FOR") or request.META.get("REMOTE_ADDR") or "").split(",")[0].strip() or None


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
@throttle_classes([PublicThrottle])
def public_form(request, token):
    resp = get_object_or_404(FormResponse.objects.select_related("template", "patient", "clinic"), token=token)
    if request.method == "POST":
        services.submit_form(resp, request.data.get("answers", {}), request.data.get("signed_name", ""), _client_ip(request))
    return Response({"clinic": resp.clinic.name, "patient": resp.patient.first_name, "name": resp.template.name,
                     "fields": resp.template.fields, "submitted": bool(resp.submitted_at)})


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
@throttle_classes([PublicThrottle])
def public_survey(request, token):
    survey = get_object_or_404(SurveyResponse.objects.select_related("clinic", "patient"), token=token)
    if request.method == "POST":
        services.answer_survey(survey, int(request.data.get("score", -1)), request.data.get("comment", ""))
    return Response({"clinic": survey.clinic.name, "patient": survey.patient.first_name, "answered": bool(survey.answered_at)})
