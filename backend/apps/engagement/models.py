from django.db import models

from apps.core.models import TenantModel
from apps.core.utils import public_token


class FormTemplate(TenantModel):
    """Formulário (anamnese pré-consulta, termo de consentimento...) enviado por link."""

    name = models.CharField(max_length=120)
    # [{"id","label","type":"text|textarea|yesno|select|consent","options":[...],"required":bool}]
    fields = models.JSONField(default=list)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]


class FormResponse(TenantModel):
    template = models.ForeignKey(FormTemplate, on_delete=models.PROTECT, related_name="responses")
    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="form_responses")
    appointment = models.ForeignKey("scheduling.Appointment", null=True, blank=True, on_delete=models.SET_NULL, related_name="form_responses")
    token = models.CharField(max_length=40, unique=True, default=public_token)
    answers = models.JSONField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    # Assinatura eletrônica simples: nome digitado + IP + data/hora
    signed_name = models.CharField(max_length=150, blank=True)
    signed_ip = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


class SurveyResponse(TenantModel):
    """Pesquisa de satisfação (NPS 0–10) enviada após a consulta."""

    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="surveys")
    appointment = models.OneToOneField("scheduling.Appointment", on_delete=models.CASCADE, related_name="survey")
    professional = models.ForeignKey("scheduling.Professional", null=True, on_delete=models.SET_NULL)
    token = models.CharField(max_length=40, unique=True, default=public_token)
    score = models.PositiveSmallIntegerField(null=True, blank=True)
    comment = models.TextField(blank=True)
    answered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
