from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.services import verify_pin
from apps.core.audit import audit
from apps.core.exceptions import DomainError
from apps.core.permissions import require
from apps.core.views import TenantViewSet, crud_permissions
from apps.patients.models import Patient
from apps.scheduling.models import Appointment, Professional

from .models import ClinicalDocument, ClinicalPhoto, MedicalRecord
from .serializers import (
    ClinicalDocumentSerializer, ClinicalPhotoSerializer, DraftDocumentSerializer, MedicalRecordSerializer, TranscribeSerializer,
)


class MedicalRecordViewSet(TenantViewSet):
    """Prontuário. Assinado = imutável. Excluir exige PIN e fica na auditoria."""

    queryset = MedicalRecord.objects.select_related("professional", "patient")
    serializer_class = MedicalRecordSerializer
    required_permissions = {**crud_permissions("records:read", "records:write"), "destroy": "records:delete"}
    filterset_fields = ["patient", "professional", "appointment"]

    def retrieve(self, request, *args, **kwargs):
        rec = self.get_object()
        audit(self.clinic, "view", "MedicalRecord", rec.id, user=request.user)
        return Response(self.get_serializer(rec).data)

    def perform_create(self, serializer):
        rec = serializer.save(clinic=self.clinic)
        audit(self.clinic, "create", "MedicalRecord", rec.id, user=self.request.user)

    def perform_update(self, serializer):
        if serializer.instance.signed_at:
            raise DomainError("Prontuário assinado não pode ser alterado")
        rec = serializer.save()
        audit(self.clinic, "update", "MedicalRecord", rec.id, user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        verify_pin(request.user, request.data.get("pin") or request.query_params.get("pin"))
        rec = self.get_object()
        if rec.signed_at:
            raise DomainError("Prontuário assinado não pode ser excluído")
        audit(self.clinic, "delete", "MedicalRecord", rec.id, user=request.user)
        rec.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    @require("records:write")
    def sign(self, request, pk=None):
        verify_pin(request.user, request.data.get("pin"))
        rec = self.get_object()
        rec.signed_at = timezone.now()
        rec.save(update_fields=["signed_at"])
        audit(self.clinic, "sign", "MedicalRecord", rec.id, user=request.user)
        return Response(self.get_serializer(rec).data)

    @action(detail=False, methods=["post"])
    @require("records:write")
    def transcribe(self, request):
        """Transcrição da consulta → rascunho SOAP pela IA. Nada é assinado sem revisão."""
        from apps.ai.scribe import get_scribe

        s = TranscribeSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        patient = get_object_or_404(Patient, pk=d["patient"], clinic=self.clinic)
        prof = get_object_or_404(Professional, pk=d["professional"], clinic=self.clinic)
        appt = get_object_or_404(Appointment, pk=d["appointment"], clinic=self.clinic) if d.get("appointment") else None
        note = get_scribe().structure(d["transcript"], patient_name=patient.name)
        rec = MedicalRecord.objects.create(
            clinic=self.clinic, patient=patient, professional=prof, appointment=appt, transcript=d["transcript"],
            ai_generated=True, **note,
        )
        audit(self.clinic, "transcribe", "MedicalRecord", rec.id, user=request.user, actor="AI")
        return Response(self.get_serializer(rec).data, status=status.HTTP_201_CREATED)


class ClinicalDocumentViewSet(TenantViewSet):
    queryset = ClinicalDocument.objects.select_related("professional")
    serializer_class = ClinicalDocumentSerializer
    required_permissions = crud_permissions("records:read", "documents:write")
    filterset_fields = ["patient", "type"]
    http_method_names = ["get", "post"]

    @action(detail=False, methods=["post"])
    @require("documents:write")
    def draft(self, request):
        """A IA redige receita/atestado/pedido a partir de instruções; o profissional revisa antes de salvar."""
        from apps.ai.scribe import get_scribe

        s = DraftDocumentSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        patient = get_object_or_404(Patient, pk=d["patient"], clinic=self.clinic)
        prof = get_object_or_404(Professional, pk=d["professional"], clinic=self.clinic)
        content = get_scribe().draft_document(ClinicalDocument.Type(d["type"]).label, d["instructions"], patient.name, prof)
        return Response({"content": content})


class ClinicalPhotoViewSet(TenantViewSet):
    queryset = ClinicalPhoto.objects.all()
    serializer_class = ClinicalPhotoSerializer
    required_permissions = crud_permissions("records:read", "records:write")
    filterset_fields = ["patient"]
