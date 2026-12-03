from rest_framework.decorators import action
from rest_framework.response import Response

from apps.core.audit import audit
from apps.core.permissions import require
from apps.core.views import TenantViewSet, crud_permissions

from . import services
from .models import Patient
from .serializers import PatientSerializer


class PatientViewSet(TenantViewSet):
    queryset = Patient.objects.select_related("referred_by")
    serializer_class = PatientSerializer
    required_permissions = crud_permissions("patients:read", "patients:write")
    search_fields = ["name", "phone", "cpf", "email"]
    filterset_fields = ["source"]

    def retrieve(self, request, *args, **kwargs):
        patient = self.get_object()
        # LGPD: registra quem abriu a ficha do paciente
        audit(request.user.clinic, "view", "Patient", patient.id, user=request.user)
        return Response(self.get_serializer(patient).data)

    def perform_create(self, serializer):
        p = serializer.save(clinic=self.clinic)
        audit(self.clinic, "create", "Patient", p.id, user=self.request.user)

    def perform_update(self, serializer):
        p = serializer.save()
        audit(self.clinic, "update", "Patient", p.id, user=self.request.user)

    @action(detail=False)
    @require("patients:read")
    def returns(self, request):
        return Response(PatientSerializer(services.due_for_return(self.clinic), many=True, context={"request": request}).data)

    @action(detail=True)
    @require("patients:read")
    def timeline(self, request, pk=None):
        """Visão 360º: consultas, prontuários, documentos, cobranças, pacotes, formulários e NPS."""
        from apps.clinical.serializers import ClinicalDocumentSerializer, ClinicalPhotoSerializer, MedicalRecordSerializer
        from apps.commercial.serializers import PatientPackageSerializer, QuoteSerializer
        from apps.engagement.serializers import FormResponseSerializer, SurveySerializer
        from apps.finance.serializers import ChargeSerializer
        from apps.scheduling.serializers import AppointmentSerializer

        p = self.get_object()
        can_records = "records:read" in request.user.permissions
        ctx = {"request": request}
        return Response({
            "appointments": AppointmentSerializer(p.appointments.select_related("professional", "service")[:50], many=True, context=ctx).data,
            "records": MedicalRecordSerializer(p.records.select_related("professional"), many=True, context=ctx).data if can_records else [],
            "documents": ClinicalDocumentSerializer(p.documents.all(), many=True, context=ctx).data if can_records else [],
            "photos": ClinicalPhotoSerializer(p.photos.all(), many=True, context=ctx).data if can_records else [],
            "charges": ChargeSerializer(p.charges.all(), many=True, context=ctx).data,
            "quotes": QuoteSerializer(p.quotes.prefetch_related("items"), many=True, context=ctx).data,
            "packages": PatientPackageSerializer(p.packages.all(), many=True, context=ctx).data,
            "forms": FormResponseSerializer(p.form_responses.select_related("template"), many=True, context=ctx).data,
            "surveys": SurveySerializer(p.surveys.all(), many=True, context=ctx).data,
            "referrals": [{"id": r.id, "name": r.name} for r in p.referrals.all()],
        })
