"""Regras de negócio de contas e clínicas."""
from django.db import transaction
from django.utils.text import slugify

from apps.core.audit import audit
from apps.core.exceptions import ConflictError, DomainError

from .models import Clinic, User

DEFAULT_STAGES = [
    ("Novo lead", "#3b82f6", "OPEN"),
    ("Em conversa", "#8b5cf6", "OPEN"),
    ("Avaliação agendada", "#f59e0b", "OPEN"),
    ("Proposta", "#ec4899", "OPEN"),
    ("Fechado", "#10b981", "WON"),
    ("Perdido", "#6b7280", "LOST"),
]

DEFAULT_AUTOMATIONS = [
    ("APPOINTMENT_REMINDER", "Confirmação de consulta", "Um dia antes, pedir a confirmação da consulta pelo WhatsApp.", {"hours_before": 24}, True),
    ("NO_SHOW_RECOVERY", "Recuperar faltas", "Quando o paciente faltar, oferecer um novo horário.", {}, True),
    ("OVERDUE_CHARGE", "Cobrança em aberto", "Lembrar pacientes com cobranças vencidas (no máximo 3 lembretes).", {"max_reminders": 3}, True),
    ("RETURN_REMINDER", "Lembrete de retorno", "Avisar pacientes cujo retorno vence nos próximos 7 dias.", {"days_before": 7}, True),
    ("BIRTHDAY", "Aniversariantes", "Enviar parabéns no aniversário do paciente.", {}, False),
    ("WAITLIST_FILL", "Encaixe da lista de espera", "Quando uma consulta for cancelada, sugerir o horário para quem está na lista de espera.", {}, True),
    ("SATISFACTION_SURVEY", "Pesquisa de satisfação", "Depois da consulta, enviar a pesquisa de 0 a 10.", {}, True),
    ("PRE_VISIT_FORM", "Anamnese pré-consulta", "Ao agendar, enviar o formulário de anamnese para o paciente preencher.", {}, True),
    ("DAILY_SUMMARY", "Resumo do dia", "Todo fim de tarde, resumo dos números do dia e da agenda de amanhã.", {}, True),
]

DEFAULT_FORM_FIELDS = [
    {"id": "queixa", "label": "Qual o motivo da consulta?", "type": "textarea", "required": True},
    {"id": "medicamentos", "label": "Usa algum medicamento? Quais?", "type": "textarea"},
    {"id": "alergias", "label": "Tem alguma alergia?", "type": "yesno"},
    {"id": "alergias_quais", "label": "Se sim, quais?", "type": "text"},
    {"id": "cirurgias", "label": "Já fez alguma cirurgia?", "type": "yesno"},
    {"id": "fumante", "label": "Fuma?", "type": "select", "options": ["Não", "Sim", "Ex-fumante"]},
    {"id": "consentimento", "label": "Autorizo o uso dos meus dados para fins de atendimento (LGPD).", "type": "consent", "required": True},
]


def _unique_slug(name: str) -> str:
    base = slugify(name) or "clinica"
    slug, i = base, 2
    while Clinic.objects.filter(slug=slug).exists():
        slug, i = f"{base}-{i}", i + 1
    return slug


@transaction.atomic
def create_clinic(name: str, phone: str = "") -> Clinic:
    """Cria uma clínica já pronta para uso: funil, automações e anamnese padrão."""
    from apps.ai.models import Automation
    from apps.commercial.models import PipelineStage
    from apps.engagement.models import FormTemplate

    clinic = Clinic.objects.create(name=name, phone=phone, slug=_unique_slug(name))
    PipelineStage.objects.bulk_create(
        PipelineStage(clinic=clinic, name=n, color=c, kind=k, order=i) for i, (n, c, k) in enumerate(DEFAULT_STAGES)
    )
    Automation.objects.bulk_create(
        Automation(clinic=clinic, trigger=t, name=n, description=d, config=cfg, active=a) for t, n, d, cfg, a in DEFAULT_AUTOMATIONS
    )
    FormTemplate.objects.create(clinic=clinic, name="Anamnese pré-consulta", fields=DEFAULT_FORM_FIELDS)
    return clinic


@transaction.atomic
def signup(clinic_name: str, name: str, email: str, password: str, phone: str = "") -> User:
    if User.objects.filter(email__iexact=email).exists():
        raise ConflictError("E-mail já cadastrado")
    clinic = create_clinic(clinic_name, phone)
    user = User.objects.create_user(email=email, password=password, name=name, clinic=clinic, role=User.Role.ADMIN)
    audit(clinic, "signup", "Clinic", clinic.id, user=user)
    return user


def create_member(clinic: Clinic, actor: User, *, name: str, email: str, password: str, role: str) -> User:
    if User.objects.filter(email__iexact=email).exists():
        raise ConflictError("E-mail já cadastrado")
    user = User.objects.create_user(email=email, password=password, name=name, clinic=clinic, role=role)
    audit(clinic, "create", "User", user.id, user=actor, data={"role": role})
    return user


def verify_pin(user: User, pin: str | None) -> None:
    """Ações sensíveis (caixa, prontuário) exigem o PIN do usuário."""
    if not user.pin_hash:
        raise DomainError("Defina um PIN em Configurações antes desta ação")
    if not user.check_pin(pin):
        raise DomainError("PIN inválido", 403)
