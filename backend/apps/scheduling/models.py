from django.conf import settings
from django.db import models

from apps.core.models import TenantModel


class Professional(TenantModel):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="professional")
    name = models.CharField(max_length=120)
    specialty = models.CharField(max_length=80)
    council = models.CharField("Conselho (CRM/CRO...)", max_length=40, blank=True)
    color = models.CharField(max_length=9, default="#2563eb")
    payout_percent = models.PositiveSmallIntegerField("% de repasse", default=50)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Service(TenantModel):
    """Procedimento/consulta com preço e duração padrão."""

    name = models.CharField(max_length=120)
    duration_min = models.PositiveIntegerField(default=30)
    price_cents = models.PositiveIntegerField(default=0)
    return_in_days = models.PositiveIntegerField("Sugerir retorno em (dias)", null=True, blank=True)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Appointment(TenantModel):
    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Agendada"
        CONFIRMED = "CONFIRMED", "Confirmada"
        CHECKED_IN = "CHECKED_IN", "Na sala de espera"
        CALLED = "CALLED", "Chamada"
        IN_PROGRESS = "IN_PROGRESS", "Em atendimento"
        COMPLETED = "COMPLETED", "Concluída"
        NO_SHOW = "NO_SHOW", "Faltou"
        CANCELED = "CANCELED", "Cancelada"

    class Type(models.TextChoices):
        IN_PERSON = "IN_PERSON", "Presencial"
        TELEMEDICINE = "TELEMEDICINE", "Teleconsulta"

    patient = models.ForeignKey("patients.Patient", on_delete=models.PROTECT, related_name="appointments")
    professional = models.ForeignKey(Professional, on_delete=models.PROTECT, related_name="appointments")
    service = models.ForeignKey(Service, null=True, blank=True, on_delete=models.SET_NULL, related_name="appointments")
    package = models.ForeignKey("commercial.PatientPackage", null=True, blank=True, on_delete=models.SET_NULL, related_name="appointments")
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.SCHEDULED)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.IN_PERSON)
    price_cents = models.PositiveIntegerField(default=0)
    room = models.CharField(max_length=40, blank=True)
    notes = models.TextField(blank=True)
    telemed_url = models.URLField(blank=True)
    booked_online = models.BooleanField(default=False)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    checked_in_at = models.DateTimeField(null=True, blank=True)
    called_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["starts_at"]
        indexes = [models.Index(fields=["clinic", "starts_at"]), models.Index(fields=["professional", "starts_at"])]

    def __str__(self):
        return f"{self.patient} · {self.starts_at:%d/%m %H:%M}"


class WaitlistEntry(TenantModel):
    class Status(models.TextChoices):
        OPEN = "OPEN", "Aguardando"
        SCHEDULED = "SCHEDULED", "Encaixado"
        CANCELED = "CANCELED", "Cancelado"

    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="waitlist")
    professional = models.ForeignKey(Professional, null=True, blank=True, on_delete=models.SET_NULL)
    service = models.ForeignKey(Service, null=True, blank=True, on_delete=models.SET_NULL)
    preferred_period = models.CharField(max_length=20, blank=True)  # manhã, tarde, qualquer
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.OPEN)

    class Meta:
        ordering = ["created_at"]
