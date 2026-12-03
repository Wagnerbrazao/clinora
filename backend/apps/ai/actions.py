"""
Fila de aprovação — "a IA executa, sua equipe decide".

Cada tipo de ação tem um handler registrado (Strategy + Open/Closed):
para criar uma ação nova, basta escrever outra função com @handler("KIND").
"""
import logging
from dataclasses import dataclass, field
from datetime import datetime

from django.db import transaction
from django.db.models import Count, Q, Sum
from django.utils import timezone

from apps.core.audit import audit
from apps.core.exceptions import DomainError
from apps.core.utils import brl, fmt_dt

from .llm import Usage
from .models import AiAction

log = logging.getLogger("clinora")

HANDLERS: dict[str, callable] = {}


def handler(kind: str):
    def register(fn):
        HANDLERS[kind] = fn
        return fn

    return register


@dataclass
class Proposal:
    kind: str
    title: str
    payload: dict
    summary: str = ""
    reasoning: str = ""
    dedupe_key: str = ""
    extra: dict = field(default_factory=dict)


def autonomy(clinic, kind: str) -> str:
    return (clinic.ai_settings or {}).get(kind, "approval")


def propose(clinic, p: Proposal, source: str, usage: Usage | None = None) -> AiAction | None:
    """Registra a proposta. Autonomia 'auto' executa na hora; 'off' descarta."""
    if p.kind not in HANDLERS:
        raise ValueError(f"Ação desconhecida: {p.kind}")
    mode = autonomy(clinic, p.kind)
    if mode == "off":
        return None
    if p.dedupe_key and AiAction.objects.filter(clinic=clinic, kind=p.kind, dedupe_key=p.dedupe_key).exclude(status=AiAction.Status.REJECTED).exists():
        return None
    usage = usage or Usage()
    action = AiAction.objects.create(
        clinic=clinic, kind=p.kind, title=p.title, summary=p.summary, reasoning=p.reasoning, payload=p.payload,
        dedupe_key=p.dedupe_key, source=source, model=usage.model, input_tokens=usage.input_tokens,
        output_tokens=usage.output_tokens, cost_micro_usd=usage.cost_micro_usd, duration_ms=usage.duration_ms,
    )
    audit(clinic, "propose", "AiAction", action.id, actor="AI", data={"kind": p.kind, "title": p.title})
    return execute(action) if mode == "auto" else action


def approve(action: AiAction, user, edits: dict | None = None) -> AiAction:
    if action.status != AiAction.Status.PROPOSED:
        raise DomainError("Ação já decidida")
    if edits:
        action.payload = {**action.payload, **edits}
    action.status, action.decided_by, action.decided_at = AiAction.Status.APPROVED, user, timezone.now()
    action.save()
    audit(action.clinic, "approve_with_edits" if edits else "approve", "AiAction", action.id, user=user)
    return execute(action)


def reject(action: AiAction, user) -> AiAction:
    if action.status != AiAction.Status.PROPOSED:
        raise DomainError("Ação já decidida")
    action.status, action.decided_by, action.decided_at = AiAction.Status.REJECTED, user, timezone.now()
    action.save()
    audit(action.clinic, "reject", "AiAction", action.id, user=user)
    return action


def execute(action: AiAction) -> AiAction:
    try:
        with transaction.atomic():
            result = HANDLERS[action.kind](action.clinic, action.payload) or {}
        action.status, action.executed_at, action.result = AiAction.Status.EXECUTED, timezone.now(), result
        audit(action.clinic, "execute", "AiAction", action.id, actor="AI", data=result)
    except Exception as e:  # noqa: BLE001 — a falha fica registrada na própria ação
        log.warning("Falha ao executar %s: %s", action.kind, e)
        action.status, action.error = AiAction.Status.FAILED, str(e)
    action.save()
    return action


def stats(clinic) -> dict:
    since = timezone.localtime().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    S = AiAction.Status
    agg = AiAction.objects.filter(clinic=clinic, created_at__gte=since).aggregate(
        total=Count("id"),
        pending=Count("id", filter=Q(status=S.PROPOSED)),
        executed=Count("id", filter=Q(status=S.EXECUTED)),
        rejected=Count("id", filter=Q(status=S.REJECTED)),
        failed=Count("id", filter=Q(status=S.FAILED)),
        cost=Sum("cost_micro_usd"),
        tin=Sum("input_tokens"),
        tout=Sum("output_tokens"),
    )
    decided = agg["executed"] + agg["rejected"] + agg["failed"]
    return {
        "since": since.date().isoformat(), "total": agg["total"], "pending": agg["pending"], "executed": agg["executed"],
        "rejected": agg["rejected"], "failed": agg["failed"],
        "approval_rate": round((agg["executed"] + agg["failed"]) * 100 / decided) if decided else None,
        "cost_usd": round((agg["cost"] or 0) / 1_000_000, 4), "tokens": (agg["tin"] or 0) + (agg["tout"] or 0),
    }


# ── Handlers ──────────────────────────────────────────────


def _dt(value: str) -> datetime:
    dt = datetime.fromisoformat(value)
    return timezone.make_aware(dt) if timezone.is_naive(dt) else dt


@handler("REPLY_WHATSAPP")
def _reply_whatsapp(clinic, p):
    from apps.messaging.models import Conversation
    from apps.messaging.services import send_in_conversation

    conv = Conversation.objects.get(id=p["conversation_id"], clinic=clinic)
    return {"message_id": send_in_conversation(conv, p["body"], author="AI", author_name="IA").id}


@handler("SEND_MESSAGE")
def _send_message(clinic, p):
    from apps.messaging.services import send_to_phone
    from apps.patients.models import Patient

    patient = Patient.objects.filter(id=p.get("patient_id"), clinic=clinic).first()
    return {"message_id": send_to_phone(clinic, p["phone"], p["name"], p["body"], author="AI", patient=patient).id}


@handler("SCHEDULE_APPOINTMENT")
def _schedule(clinic, p):
    from apps.messaging.services import send_to_phone
    from apps.patients.models import Patient
    from apps.patients.services import find_or_create_by_phone
    from apps.scheduling import services as sched
    from apps.scheduling.models import Professional, Service

    if p.get("patient_id"):
        patient = Patient.objects.get(id=p["patient_id"], clinic=clinic)
    else:
        patient = find_or_create_by_phone(clinic, p["phone"], p["patient_name"], "WhatsApp")
    appt = sched.create_appointment(
        clinic, patient=patient, professional=Professional.objects.get(id=p["professional_id"], clinic=clinic),
        service=Service.objects.filter(id=p.get("service_id"), clinic=clinic).first(), starts_at=_dt(p["starts_at"]),
        type=p.get("type", "IN_PERSON"), actor=sched.Actor.ai(),
    )
    if patient.phone:
        send_to_phone(clinic, patient.phone, patient.name,
                      p.get("notify_message") or f"Pronto, {patient.first_name}! Sua consulta com {appt.professional.name} ficou marcada para {fmt_dt(appt.starts_at)}.",
                      author="AI", patient=patient)
    return {"appointment_id": appt.id}


@handler("CONFIRM_APPOINTMENT")
def _confirm(clinic, p):
    """Com `message`: pede a confirmação ao paciente. Sem: marca a consulta como confirmada."""
    from apps.messaging.services import send_to_phone
    from apps.scheduling import services as sched
    from apps.scheduling.models import Appointment

    appt = Appointment.objects.select_related("patient").get(id=p["appointment_id"], clinic=clinic)
    if p.get("message"):
        send_to_phone(clinic, appt.patient.phone, appt.patient.name, p["message"], author="AI", patient=appt.patient)
        return {"asked": True}
    sched.change_status(appt, Appointment.Status.CONFIRMED, actor=sched.Actor.ai())
    return {"confirmed": True}


@handler("CANCEL_APPOINTMENT")
def _cancel(clinic, p):
    from apps.scheduling import services as sched
    from apps.scheduling.models import Appointment

    sched.change_status(Appointment.objects.get(id=p["appointment_id"], clinic=clinic), Appointment.Status.CANCELED, actor=sched.Actor.ai())
    return {"canceled": True}


@handler("RESCHEDULE_APPOINTMENT")
def _reschedule(clinic, p):
    from apps.scheduling import services as sched
    from apps.scheduling.models import Appointment

    appt = sched.reschedule(Appointment.objects.get(id=p["appointment_id"], clinic=clinic), _dt(p["starts_at"]), actor=sched.Actor.ai())
    return {"starts_at": appt.starts_at.isoformat()}


@handler("FILL_WAITLIST_SLOT")
def _fill_waitlist(clinic, p):
    from apps.messaging.services import send_to_phone
    from apps.scheduling import services as sched
    from apps.scheduling.models import Professional, WaitlistEntry

    entry = WaitlistEntry.objects.select_related("patient").get(id=p["waitlist_id"], clinic=clinic)
    if entry.status != WaitlistEntry.Status.OPEN:
        raise DomainError("Esta pessoa não está mais na lista de espera")
    appt = sched.create_appointment(clinic, patient=entry.patient, professional=Professional.objects.get(id=p["professional_id"], clinic=clinic),
                                    service=entry.service, starts_at=_dt(p["starts_at"]), actor=sched.Actor.ai())
    entry.status = WaitlistEntry.Status.SCHEDULED
    entry.save(update_fields=["status"])
    if entry.patient.phone:
        send_to_phone(clinic, entry.patient.phone, entry.patient.name,
                      f"Olá, {entry.patient.first_name}! Abriu um horário e encaixamos você: {fmt_dt(appt.starts_at)} com {appt.professional.name}. Pode confirmar?",
                      author="AI", patient=entry.patient)
    return {"appointment_id": appt.id}


@handler("CREATE_CHARGE")
def _charge(clinic, p):
    """Cria a cobrança e envia — ou, com `charge_id`, reenvia o lembrete de uma cobrança existente."""
    from apps.finance import services as fin
    from apps.finance.models import Charge
    from apps.messaging.services import send_to_phone
    from apps.patients.models import Patient

    if p.get("charge_id"):
        charge = Charge.objects.select_related("patient").get(id=p["charge_id"], clinic=clinic)
        charge.reminders_sent += 1
        charge.save(update_fields=["reminders_sent"])
    else:
        charge = fin.create_charge(clinic, patient=Patient.objects.get(id=p["patient_id"], clinic=clinic), amount_cents=int(p["amount_cents"]),
                                   method=p.get("method", "PIX"), description=p["description"], actor="AI")
    if charge.patient.phone:
        how = f"Pix copia e cola:\n{charge.pix_code}" if charge.pix_code else f"Pague pelo link: {charge.payment_url}"
        send_to_phone(clinic, charge.patient.phone, charge.patient.name,
                      p.get("message") or f"Olá, {charge.patient.first_name}! Segue o pagamento de {brl(charge.amount_cents)} ({charge.description}).\n{how}",
                      author="AI", patient=charge.patient)
    return {"charge_id": charge.id}


@handler("DAILY_SUMMARY")
def _daily_summary(clinic, p):
    return {"acknowledged": True}
