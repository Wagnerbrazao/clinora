from django.db.models.functions import Coalesce
from django.db.models import Count, Sum
from django.shortcuts import get_object_or_404
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.core.permissions import require
from apps.core.utils import brl
from apps.core.views import TenantViewSet, crud_permissions
from apps.patients.serializers import PatientSerializer

from . import services
from .models import Campaign, Lead, PatientPackage, PipelineStage, Quote
from .serializers import CampaignSerializer, LeadSerializer, PatientPackageSerializer, QuoteSerializer, StageSerializer


class StageViewSet(TenantViewSet):
    queryset = PipelineStage.objects.all()
    serializer_class = StageSerializer
    required_permissions = crud_permissions("commercial:read", "settings:manage")

    def get_queryset(self):
        return super().get_queryset().annotate(leads_count=Count("leads"), total_cents=Coalesce(Sum("leads__value_cents"), 0)).order_by("order")


class LeadViewSet(TenantViewSet):
    queryset = Lead.objects.select_related("stage")
    serializer_class = LeadSerializer
    required_permissions = crud_permissions("commercial:read", "commercial:write")
    filterset_fields = ["stage", "source"]
    search_fields = ["name", "phone", "interest"]

    @action(detail=True, methods=["post"])
    @require("commercial:write")
    def move(self, request, pk=None):
        stage = get_object_or_404(PipelineStage, pk=request.data.get("stage"), clinic=self.clinic)
        lead = services.move_lead(self.get_object(), stage, request.data.get("position"), request.user)
        return Response(self.get_serializer(lead).data)

    @action(detail=True, methods=["post"])
    @require("commercial:write", "patients:write")
    def convert(self, request, pk=None):
        patient = services.convert_lead(self.get_object(), request.user)
        return Response(PatientSerializer(patient, context={"request": request}).data)

    @action(detail=False, url_path="follow-ups")
    @require("commercial:read")
    def follow_ups(self, request):
        return Response(self.get_serializer(services.follow_ups_due(self.clinic), many=True).data)


class CampaignViewSet(TenantViewSet):
    queryset = Campaign.objects.all()
    serializer_class = CampaignSerializer
    required_permissions = crud_permissions("commercial:read", "commercial:write")

    @action(detail=True)
    @require("commercial:read")
    def audience(self, request, pk=None):
        people = services.campaign_audience(self.get_object())
        return Response({"count": people.count(), "sample": [p.name for p in people[:10]]})

    @action(detail=False, methods=["post"], url_path="preview-audience")
    @require("commercial:read")
    def preview_audience(self, request):
        """Prévia do público antes de salvar: body {audience: {tags, source, inactive_days}}."""
        people = services.campaign_audience(Campaign(clinic=self.clinic, audience=request.data.get("audience") or {}))
        return Response({"count": people.count(), "sample": [p.name for p in people[:10]]})

    @action(detail=True, methods=["post"])
    @require("campaigns:send")
    def send(self, request, pk=None):
        return Response(self.get_serializer(services.send_campaign(self.get_object(), request.user)).data)


class QuoteViewSet(TenantViewSet):
    queryset = Quote.objects.select_related("patient").prefetch_related("items")
    serializer_class = QuoteSerializer
    required_permissions = crud_permissions("quotes:read", "quotes:write")
    filterset_fields = ["patient", "status"]

    @action(detail=True, methods=["post"])
    @require("quotes:write")
    def send(self, request, pk=None):
        from apps.messaging.services import send_to_phone

        q = self.get_object()
        if q.patient.phone:
            lines = "\n".join(f"• {i.quantity}x {i.description} — {brl(i.unit_cents * i.quantity)}" for i in q.items.all())
            send_to_phone(q.clinic, q.patient.phone, q.patient.name,
                          f"Olá, {q.patient.first_name}! Segue seu orçamento:\n{lines}\nTotal: {brl(q.total_cents)}", author="STAFF", patient=q.patient)
        q.status = Quote.Status.SENT
        q.save(update_fields=["status"])
        return Response(self.get_serializer(q).data)

    @action(detail=True, methods=["post"])
    @require("quotes:write")
    def approve(self, request, pk=None):
        return Response(self.get_serializer(services.approve_quote(self.get_object(), request.user)).data)

    @action(detail=True, methods=["post"])
    @require("quotes:write")
    def reject(self, request, pk=None):
        q = self.get_object()
        q.status = Quote.Status.REJECTED
        q.save(update_fields=["status"])
        return Response(self.get_serializer(q).data)


class PackageViewSet(TenantViewSet):
    queryset = PatientPackage.objects.select_related("patient")
    serializer_class = PatientPackageSerializer
    required_permissions = crud_permissions("patients:read", "quotes:write")
    filterset_fields = ["patient"]
