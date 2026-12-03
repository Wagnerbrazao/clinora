from django.conf import settings
from django.db import models

from apps.core.models import TenantModel


class AiAction(TenantModel):
    """Ação proposta pela IA. Só executa depois de aprovada (ou se a autonomia for 'auto')."""

    class Status(models.TextChoices):
        PROPOSED = "PROPOSED", "Aguardando você"
        APPROVED = "APPROVED", "Aprovada"
        REJECTED = "REJECTED", "Recusada"
        EXECUTED = "EXECUTED", "Concluída"
        FAILED = "FAILED", "Falhou"

    kind = models.CharField(max_length=40)
    title = models.CharField(max_length=200)
    summary = models.TextField(blank=True)
    reasoning = models.TextField("Por que a IA sugeriu", blank=True)
    payload = models.JSONField()
    dedupe_key = models.CharField(max_length=120, blank=True, db_index=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PROPOSED)
    source = models.CharField(max_length=20)  # WHATSAPP, AUTOMATION, ASSISTANT, SYSTEM
    model = models.CharField(max_length=60, blank=True)
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    cost_micro_usd = models.PositiveIntegerField(default=0)
    duration_ms = models.PositiveIntegerField(default=0)
    decided_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    decided_at = models.DateTimeField(null=True, blank=True)
    executed_at = models.DateTimeField(null=True, blank=True)
    result = models.JSONField(null=True, blank=True)
    error = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["clinic", "status"])]


class Automation(TenantModel):
    """Fluxos proativos (confirmar consulta, recuperar falta, cobrar, lembrar retorno...)."""

    class Trigger(models.TextChoices):
        APPOINTMENT_REMINDER = "APPOINTMENT_REMINDER", "Confirmação de consulta"
        NO_SHOW_RECOVERY = "NO_SHOW_RECOVERY", "Recuperar faltas"
        OVERDUE_CHARGE = "OVERDUE_CHARGE", "Cobrança em aberto"
        RETURN_REMINDER = "RETURN_REMINDER", "Lembrete de retorno"
        BIRTHDAY = "BIRTHDAY", "Aniversariantes"
        WAITLIST_FILL = "WAITLIST_FILL", "Encaixe da lista de espera"
        SATISFACTION_SURVEY = "SATISFACTION_SURVEY", "Pesquisa de satisfação"
        PRE_VISIT_FORM = "PRE_VISIT_FORM", "Anamnese pré-consulta"
        DAILY_SUMMARY = "DAILY_SUMMARY", "Resumo do dia"

    name = models.CharField(max_length=120)
    trigger = models.CharField(max_length=30, choices=Trigger.choices)
    description = models.TextField()
    config = models.JSONField(default=dict, blank=True)
    active = models.BooleanField(default=True)
    last_run_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["clinic", "trigger"], name="uniq_automation_trigger")]
