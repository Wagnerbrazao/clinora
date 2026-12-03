from django.conf import settings
from django.db import models

from apps.core.models import TenantModel


class PaymentMethod(models.TextChoices):
    PIX = "PIX", "Pix"
    BOLETO = "BOLETO", "Boleto"
    CARD = "CARD", "Cartão"
    CASH = "CASH", "Dinheiro"
    LINK = "LINK", "Link de pagamento"
    TRANSFER = "TRANSFER", "Transferência"


class CashSession(TenantModel):
    """Caixa da recepção (abertura/fechamento com PIN)."""

    class Status(models.TextChoices):
        OPEN = "OPEN"
        CLOSED = "CLOSED"

    opened_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    opening_cents = models.PositiveIntegerField(default=0)
    closed_at = models.DateTimeField(null=True, blank=True)
    closing_cents = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)


class Payout(TenantModel):
    """Repasse ao profissional (% das consultas concluídas no período)."""

    class Status(models.TextChoices):
        PENDING = "PENDING"
        PAID = "PAID"

    professional = models.ForeignKey("scheduling.Professional", on_delete=models.PROTECT, related_name="payouts")
    period_start = models.DateField()
    period_end = models.DateField()
    gross_cents = models.PositiveIntegerField()
    percent = models.PositiveSmallIntegerField()
    amount_cents = models.PositiveIntegerField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


class Transaction(TenantModel):
    """Lançamento financeiro (conta a receber/pagar)."""

    class Type(models.TextChoices):
        INCOME = "INCOME", "Entrada"
        EXPENSE = "EXPENSE", "Saída"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pendente"
        PAID = "PAID", "Pago"
        CANCELED = "CANCELED", "Cancelado"

    type = models.CharField(max_length=10, choices=Type.choices)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    category = models.CharField(max_length=60)
    description = models.CharField(max_length=255)
    amount_cents = models.PositiveIntegerField()
    method = models.CharField(max_length=10, choices=PaymentMethod.choices, blank=True)
    due_date = models.DateField()
    paid_at = models.DateTimeField(null=True, blank=True)
    patient = models.ForeignKey("patients.Patient", null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    appointment = models.ForeignKey("scheduling.Appointment", null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    professional = models.ForeignKey("scheduling.Professional", null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    cash_session = models.ForeignKey(CashSession, null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    payout = models.ForeignKey(Payout, null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")

    class Meta:
        ordering = ["-due_date", "-created_at"]
        indexes = [models.Index(fields=["clinic", "due_date"])]


class Charge(TenantModel):
    """Cobrança enviada ao paciente via gateway (Pix, boleto, link)."""

    class Status(models.TextChoices):
        PENDING = "PENDING", "Aguardando"
        PAID = "PAID", "Paga"
        OVERDUE = "OVERDUE", "Vencida"
        CANCELED = "CANCELED", "Cancelada"

    patient = models.ForeignKey("patients.Patient", on_delete=models.PROTECT, related_name="charges")
    appointment = models.ForeignKey("scheduling.Appointment", null=True, blank=True, on_delete=models.SET_NULL)
    transaction = models.ForeignKey(Transaction, null=True, blank=True, on_delete=models.SET_NULL, related_name="charges")
    amount_cents = models.PositiveIntegerField()
    method = models.CharField(max_length=10, choices=PaymentMethod.choices)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    description = models.CharField(max_length=255)
    due_date = models.DateField()
    paid_at = models.DateTimeField(null=True, blank=True)
    installments = models.PositiveSmallIntegerField(default=1)
    gateway = models.CharField(max_length=30)
    external_id = models.CharField(max_length=80, blank=True)
    pix_code = models.TextField(blank=True)
    boleto_url = models.URLField(blank=True)
    payment_url = models.URLField(blank=True)
    reminders_sent = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["-created_at"]


class Invoice(TenantModel):
    """Nota fiscal de serviço (NFS-e)."""

    class Status(models.TextChoices):
        PENDING = "PENDING"
        ISSUED = "ISSUED"
        ERROR = "ERROR"
        CANCELED = "CANCELED"

    patient = models.ForeignKey("patients.Patient", null=True, blank=True, on_delete=models.SET_NULL)
    transaction = models.ForeignKey(Transaction, null=True, blank=True, on_delete=models.SET_NULL, related_name="invoices")
    amount_cents = models.PositiveIntegerField()
    description = models.CharField(max_length=255)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    number = models.CharField(max_length=40, blank=True)
    provider = models.CharField(max_length=30)
    issued_at = models.DateTimeField(null=True, blank=True)
    error = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
