"""
Fluxos proativos. Cada gatilho tem um "runner" registrado que olha os dados e gera propostas
(confirmar consulta, recuperar falta, cobrar, lembrar retorno...). Rodam por agendamento (cron) ou sob demanda.
"""
from datetime import timedelta

from django.utils import timezone

from apps.core.utils import brl, fmt_dt
from apps.finance.models import Charge
from apps.patients.services import birthdays_today, due_for_return
from apps.scheduling.models import Appointment

from . import actions
from .actions import Proposal
from .models import Automation

RUNNERS: dict[str, callable] = {}


def runner(trigger: str):
    def register(fn):
        RUNNERS[trigger] = fn
        return fn

    return register


@runner(Automation.Trigger.APPOINTMENT_REMINDER)
def _reminders(clinic, cfg):
    now = timezone.now()
    until = now + timedelta(hours=int(cfg.get("hours_before", 24)))
    for a in Appointment.objects.filter(clinic=clinic, status=Appointment.Status.SCHEDULED, starts_at__gt=now, starts_at__lte=until).select_related("patient", "professional"):
        if not a.patient.phone:
            continue
        yield Proposal(
            "CONFIRM_APPOINTMENT", f"Pedir confirmação a {a.patient.name}", dedupe_key=f"remind:{a.id}",
            summary=f"{fmt_dt(a.starts_at)} com {a.professional.name}",
            reasoning="Consulta nas próximas 24h ainda não confirmada.",
            payload={"appointment_id": a.id, "message": f"Olá, {a.patient.first_name}! Lembrete da sua consulta {fmt_dt(a.starts_at)} com {a.professional.name}. Podemos confirmar? Responda SIM ou peça para remarcar."},
        )


@runner(Automation.Trigger.NO_SHOW_RECOVERY)
def _no_shows(clinic, cfg):
    since = timezone.now() - timedelta(days=3)
    for a in Appointment.objects.filter(clinic=clinic, status=Appointment.Status.NO_SHOW, starts_at__gte=since).select_related("patient", "professional"):
        if not a.patient.phone:
            continue
        yield Proposal(
            "SEND_MESSAGE", f"Recuperar falta de {a.patient.name}", dedupe_key=f"noshow:{a.id}",
            reasoning=f"Faltou em {fmt_dt(a.starts_at)} e não tem nova consulta.",
            payload={"patient_id": a.patient_id, "phone": a.patient.phone, "name": a.patient.name,
                     "body": f"Oi, {a.patient.first_name}, sentimos sua falta hoje! Quer que eu encontre um novo horário com {a.professional.name}?"},
        )


@runner(Automation.Trigger.OVERDUE_CHARGE)
def _overdue(clinic, cfg):
    max_reminders = int(cfg.get("max_reminders", 3))
    for c in Charge.objects.filter(clinic=clinic, status=Charge.Status.OVERDUE, reminders_sent__lt=max_reminders).select_related("patient"):
        yield Proposal(
            "CREATE_CHARGE", "Cobrar consulta em aberto", dedupe_key=f"overdue:{c.id}:{c.reminders_sent}",
            summary=f"{c.patient.name} · {brl(c.amount_cents)}",
            reasoning=f"Vencida em {c.due_date:%d/%m}. Lembrete {c.reminders_sent + 1} de {max_reminders}.",
            payload={"charge_id": c.id},
        )


@runner(Automation.Trigger.RETURN_REMINDER)
def _returns(clinic, cfg):
    for p in due_for_return(clinic, int(cfg.get("days_before", 7))):
        if p.phone:
            yield Proposal(
                "SEND_MESSAGE", f"Lembrar retorno de {p.name}", dedupe_key=f"return:{p.id}:{p.return_due_at}",
                reasoning=f"Retorno previsto para {p.return_due_at:%d/%m}.",
                payload={"patient_id": p.id, "phone": p.phone, "name": p.name,
                         "body": f"Olá, {p.first_name}! Está chegando a hora do seu retorno. Quer que eu agende para você?"},
            )


@runner(Automation.Trigger.BIRTHDAY)
def _birthdays(clinic, cfg):
    year = timezone.localdate().year
    for p in birthdays_today(clinic):
        if p.phone:
            yield Proposal(
                "SEND_MESSAGE", f"Parabéns para {p.name}", dedupe_key=f"bday:{p.id}:{year}", reasoning="Aniversário hoje.",
                payload={"patient_id": p.id, "phone": p.phone, "name": p.name, "body": f"Feliz aniversário, {p.first_name}! 🎉 Toda a equipe da {clinic.name} deseja um ótimo dia."},
            )


@runner(Automation.Trigger.DAILY_SUMMARY)
def _daily_summary(clinic, cfg):
    today = timezone.localdate()
    if timezone.localtime().hour < int(cfg.get("hour", 17)):
        return
    qs = Appointment.objects.filter(clinic=clinic, starts_at__date=today)
    tomorrow = Appointment.objects.filter(clinic=clinic, starts_at__date=today + timedelta(days=1)).exclude(status=Appointment.Status.CANCELED)
    done, missed = qs.filter(status=Appointment.Status.COMPLETED).count(), qs.filter(status=Appointment.Status.NO_SHOW).count()
    unconfirmed = tomorrow.filter(status=Appointment.Status.SCHEDULED).count()
    text = f"Hoje: {done} atendimentos concluídos, {missed} faltas. Amanhã: {tomorrow.count()} consultas, {unconfirmed} sem confirmação."
    yield Proposal("DAILY_SUMMARY", "Resumo do dia pronto", payload={"text": text}, summary=text, dedupe_key=f"summary:{today}",
                   reasoning="Resumo automático de fim de dia.")


def run_clinic(clinic) -> int:
    created = 0
    for auto in Automation.objects.filter(clinic=clinic, active=True):
        fn = RUNNERS.get(auto.trigger)
        if not fn:
            continue  # gatilhos por evento (pesquisa, anamnese, lista de espera) rodam via sinais
        for proposal in fn(clinic, auto.config or {}) or []:
            if actions.propose(clinic, proposal, "AUTOMATION"):
                created += 1
        auto.last_run_at = timezone.now()
        auto.save(update_fields=["last_run_at"])
    return created


def run_all() -> int:
    from apps.accounts.models import Clinic
    from apps.finance.services import mark_overdue_charges

    mark_overdue_charges()
    return sum(run_clinic(c) for c in Clinic.objects.all())
