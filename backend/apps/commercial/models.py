from django.db import models

from apps.core.models import TenantModel


class PipelineStage(TenantModel):
    class Kind(models.TextChoices):
        OPEN = "OPEN"
        WON = "WON"
        LOST = "LOST"

    name = models.CharField(max_length=60)
    order = models.PositiveSmallIntegerField()
    color = models.CharField(max_length=9, default="#3b82f6")
    kind = models.CharField(max_length=5, choices=Kind.choices, default=Kind.OPEN)

    class Meta:
        ordering = ["order"]


class Lead(TenantModel):
    stage = models.ForeignKey(PipelineStage, on_delete=models.PROTECT, related_name="leads")
    patient = models.ForeignKey("patients.Patient", null=True, blank=True, on_delete=models.SET_NULL, related_name="leads")
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    source = models.CharField(max_length=60, blank=True)
    interest = models.CharField(max_length=120, blank=True)
    value_cents = models.PositiveIntegerField(default=0)
    notes = models.TextField(blank=True)
    next_follow_up_at = models.DateTimeField(null=True, blank=True)
    lost_reason = models.CharField(max_length=255, blank=True)
    position = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["position", "-created_at"]


class Campaign(TenantModel):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Rascunho"
        SENT = "SENT", "Enviada"

    name = models.CharField(max_length=120)
    message = models.TextField(help_text="Use {nome} para personalizar")
    # Filtro de público: {"tags": [...], "source": "...", "inactive_days": 180}
    audience = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    sent_at = models.DateTimeField(null=True, blank=True)
    sent_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-created_at"]


class Quote(TenantModel):
    """Orçamento de tratamento."""

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Rascunho"
        SENT = "SENT", "Enviado"
        APPROVED = "APPROVED", "Aprovado"
        REJECTED = "REJECTED", "Recusado"

    patient = models.ForeignKey("patients.Patient", on_delete=models.PROTECT, related_name="quotes")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    discount_cents = models.PositiveIntegerField(default=0)
    valid_until = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def subtotal_cents(self):
        return sum(i.quantity * i.unit_cents for i in self.items.all())

    @property
    def total_cents(self):
        return max(self.subtotal_cents - self.discount_cents, 0)


class QuoteItem(models.Model):
    quote = models.ForeignKey(Quote, on_delete=models.CASCADE, related_name="items")
    service = models.ForeignKey("scheduling.Service", null=True, blank=True, on_delete=models.SET_NULL)
    description = models.CharField(max_length=160)
    quantity = models.PositiveIntegerField(default=1)
    unit_cents = models.PositiveIntegerField()


class PatientPackage(TenantModel):
    """Pacote de sessões (ex.: 'Peeling · 4 sessões'), consumido a cada agendamento."""

    patient = models.ForeignKey("patients.Patient", on_delete=models.CASCADE, related_name="packages")
    service = models.ForeignKey("scheduling.Service", null=True, blank=True, on_delete=models.SET_NULL)
    name = models.CharField(max_length=120)
    total_sessions = models.PositiveSmallIntegerField()
    used_sessions = models.PositiveSmallIntegerField(default=0)
    price_cents = models.PositiveIntegerField()
    expires_at = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def remaining(self):
        return self.total_sessions - self.used_sessions
