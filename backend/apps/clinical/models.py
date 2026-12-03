from django.db import models

from apps.core.models import TenantModel


class MedicalRecord(TenantModel):
    """Prontuário (evolução clínica). Só é assinado depois da revisão do profissional."""

    patient = models.ForeignKey("patients.Patient", on_delete=models.PROTECT, related_name="records")
    professional = models.ForeignKey("scheduling.Professional", on_delete=models.PROTECT, related_name="records")
    appointment = models.ForeignKey("scheduling.Appointment", null=True, blank=True, on_delete=models.SET_NULL, related_name="records")
    template = models.CharField(max_length=40, default="SOAP")
    subjective = models.TextField("Subjetivo / queixa", blank=True)
    objective = models.TextField("Objetivo / exame", blank=True)
    assessment = models.TextField("Avaliação / hipótese", blank=True)
    plan = models.TextField("Plano / conduta", blank=True)
    transcript = models.TextField(blank=True)
    ai_generated = models.BooleanField(default=False)
    signed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class ClinicalDocument(TenantModel):
    class Type(models.TextChoices):
        PRESCRIPTION = "PRESCRIPTION", "Receita"
        CERTIFICATE = "CERTIFICATE", "Atestado"
        EXAM_REQUEST = "EXAM_REQUEST", "Pedido de exame"
        REFERRAL = "REFERRAL", "Encaminhamento"

    patient = models.ForeignKey("patients.Patient", on_delete=models.PROTECT, related_name="documents")
    professional = models.ForeignKey("scheduling.Professional", on_delete=models.PROTECT, related_name="documents")
    type = models.CharField(max_length=20, choices=Type.choices)
    content = models.TextField()

    class Meta:
        ordering = ["-created_at"]


class ClinicalPhoto(TenantModel):
    """Fotos de antes/depois no prontuário (estética, odontologia)."""

    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="photos")
    image_url = models.URLField()
    label = models.CharField(max_length=60, blank=True)  # "antes", "depois", "sessão 2"
    taken_at = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["taken_at", "created_at"]
