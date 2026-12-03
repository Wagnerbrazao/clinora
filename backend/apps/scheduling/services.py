"""Regras da agenda: conflitos de horário, máquina de estados do atendimento e horários livres."""
from datetime import date, datetime, timedelta

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.core import events
from apps.core.audit import audit
from apps.core.exceptions import ConflictError, DomainError, NotFound
from apps.core.integrations import registry

from .models import Appointment, Professional, Service, WaitlistEntry

S = Appointment.Status

TRANSITIONS = {
    S.SCHEDULED: {S.CONFIRMED, S.CHECKED_IN, S.CANCELED, S.NO_SHOW},
    S.CONFIRMED: {S.CHECKED_IN, S.CANCELED, S.NO_SHOW, S.SCHEDULED},
    S.CHECKED_IN: {S.CALLED, S.IN_PROGRESS, S.CANCELED},
    S.CALLED: {S.IN_PROGRESS, S.CHECKED_IN},
    S.IN_PROGRESS: {S.COMPLETED},
    S.COMPLETED: set(),
    S.NO_SHOW: {S.SCHEDULED},
    S.CANCELED: {S.SCHEDULED},
}

TIMESTAMP_FIELD = {
    S.CONFIRMED: "confirmed_at",
    S.CHECKED_IN: "checked_in_at",
    S.CALLED: "called_at",
    S.IN_PROGRESS: "started_at",
    S.COMPLETED: "finished_at",
}

BLOCKING = [S.SCHEDULED, S.CONFIRMED, S.CHECKED_IN, S.CALLED, S.IN_PROGRESS, S.COMPLETED]
SLOT_STEP_MIN = 15


class Actor:
    """Quem executa a ação: usuário, IA ou sistema (vai para a auditoria)."""

    def __init__(self, user=None, kind: str | None = None):
        self.user = user
        self.kind = kind or ("USER" if user else "SYSTEM")

    @classmethod
    def ai(cls):
        return cls(kind="AI")


def can_transition(current: str, target: str) -> bool:
    return current == target or target in TRANSITIONS[current]


def _ensure_free(professional: Professional, starts_at: datetime, ends_at: datetime, ignore_id=None):
    qs = Appointment.objects.filter(professional=professional, status__in=BLOCKING, starts_at__lt=ends_at, ends_at__gt=starts_at)
    if ignore_id:
        qs = qs.exclude(id=ignore_id)
    if qs.exists():
        raise ConflictError("O profissional já tem consulta neste horário")


@transaction.atomic
def create_appointment(clinic, *, patient, professional, starts_at: datetime, service: Service | None = None,
                       duration_min: int | None = None, type: str = Appointment.Type.IN_PERSON, price_cents: int | None = None,
                       notes: str = "", room: str = "", package=None, booked_online=False, actor: Actor | None = None) -> Appointment:
    actor = actor or Actor()
    for obj in (patient, professional, service, package):
        if obj is not None and obj.clinic_id != clinic.id:
            raise NotFound("Registro não encontrado")
    duration = duration_min or (service.duration_min if service else 30)
    ends_at = starts_at + timedelta(minutes=duration)
    _ensure_free(professional, starts_at, ends_at)

    if package is not None:
        if package.patient_id != patient.id:
            raise DomainError("Pacote é de outro paciente")
        if package.remaining <= 0:
            raise DomainError("Pacote sem sessões disponíveis")
        package.__class__.objects.filter(id=package.id).update(used_sessions=F("used_sessions") + 1)

    appt = Appointment.objects.create(
        clinic=clinic, patient=patient, professional=professional, service=service, package=package,
        starts_at=starts_at, ends_at=ends_at, type=type, notes=notes, room=room, booked_online=booked_online,
        price_cents=0 if package else (price_cents if price_cents is not None else (service.price_cents if service else 0)),
    )
    if appt.type == Appointment.Type.TELEMEDICINE:
        appt.telemed_url = registry.video().create_room(appt.id)
        appt.save(update_fields=["telemed_url"])

    audit(clinic, "create", "Appointment", appt.id, user=actor.user, actor=actor.kind)
    transaction.on_commit(lambda: events.appointment_created.send(sender=Appointment, appointment=appt))
    return appt


@transaction.atomic
def reschedule(appt: Appointment, starts_at: datetime, *, professional: Professional | None = None, actor: Actor | None = None) -> Appointment:
    actor = actor or Actor()
    duration = appt.ends_at - appt.starts_at
    professional = professional or appt.professional
    _ensure_free(professional, starts_at, starts_at + duration, ignore_id=appt.id)
    previous = appt.starts_at
    appt.starts_at, appt.ends_at, appt.professional = starts_at, starts_at + duration, professional
    appt.status, appt.confirmed_at = S.SCHEDULED, None
    appt.save()
    audit(appt.clinic, "reschedule", "Appointment", appt.id, user=actor.user, actor=actor.kind,
          data={"from": previous.isoformat(), "to": starts_at.isoformat()})
    return appt


@transaction.atomic
def change_status(appt: Appointment, target: str, *, actor: Actor | None = None, room: str | None = None) -> Appointment:
    actor = actor or Actor()
    previous = appt.status
    if not can_transition(previous, target):
        raise DomainError(f"Não é possível mudar de {appt.get_status_display()} para {S(target).label}")
    appt.status = target
    if field := TIMESTAMP_FIELD.get(target):
        setattr(appt, field, timezone.now())
    if room:
        appt.room = room
    appt.save()
    if target == S.CANCELED and appt.package_id:
        type(appt.package).objects.filter(id=appt.package_id).update(used_sessions=F("used_sessions") - 1)
    if target == S.COMPLETED and appt.service and appt.service.return_in_days:
        appt.patient.return_due_at = timezone.localdate() + timedelta(days=appt.service.return_in_days)
        appt.patient.save(update_fields=["return_due_at"])

    audit(appt.clinic, f"status:{target}", "Appointment", appt.id, user=actor.user, actor=actor.kind)
    if previous != target:
        transaction.on_commit(lambda: events.appointment_status_changed.send(sender=Appointment, appointment=appt, previous_status=previous))
    return appt


def available_slots(clinic, professional: Professional, day: date, duration_min: int = 30) -> list[datetime]:
    """Horários livres de um profissional num dia (grade de 15 em 15 min, dentro do expediente)."""
    if day.weekday() not in (clinic.working_days or range(7)):
        return []
    tz = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, datetime.min.time()), tz)
    busy = list(
        Appointment.objects.filter(professional=professional, status__in=BLOCKING, starts_at__gte=start, starts_at__lt=start + timedelta(days=1))
        .values_list("starts_at", "ends_at")
    )
    now = timezone.now()
    slots = []
    minute = clinic.opening_hour * 60
    while minute + duration_min <= clinic.closing_hour * 60:
        s = start + timedelta(minutes=minute)
        e = s + timedelta(minutes=duration_min)
        if s > now and not any(b_s < e and b_e > s for b_s, b_e in busy):
            slots.append(s)
        minute += SLOT_STEP_MIN
    return slots


def next_available(clinic, professional: Professional, duration_min: int = 30, days: int = 14, limit: int = 6) -> list[datetime]:
    today = timezone.localdate()
    found: list[datetime] = []
    for i in range(days):
        found += available_slots(clinic, professional, today + timedelta(days=i), duration_min)
        if len(found) >= limit:
            break
    return found[:limit]


def reception_board(clinic) -> dict:
    """Sala de espera do dia, agrupada por etapa."""
    today = timezone.localdate()
    qs = Appointment.objects.filter(clinic=clinic, starts_at__date=today).select_related("patient", "professional", "service")
    groups = {"upcoming": [S.SCHEDULED, S.CONFIRMED], "waiting": [S.CHECKED_IN], "called": [S.CALLED],
              "in_progress": [S.IN_PROGRESS], "done": [S.COMPLETED], "missed": [S.NO_SHOW, S.CANCELED]}
    return {k: [a for a in qs if a.status in v] for k, v in groups.items()}


def call_panel(clinic) -> dict:
    """Dados da TV do painel de chamadas: chamada atual e últimas chamadas."""
    today = timezone.localdate()
    calls = list(
        Appointment.objects.filter(clinic=clinic, starts_at__date=today, called_at__isnull=False)
        .select_related("patient", "professional").order_by("-called_at")[:6]
    )
    rows = [{"id": a.id, "patient": a.patient.name, "professional": a.professional.name, "room": a.room or "Consultório", "called_at": a.called_at} for a in calls]
    return {"current": rows[0] if rows else None, "history": rows[1:]}


def first_waitlist_match(clinic, professional: Professional) -> WaitlistEntry | None:
    from django.db.models import Q

    return (
        WaitlistEntry.objects.filter(clinic=clinic, status=WaitlistEntry.Status.OPEN)
        .filter(Q(professional=professional) | Q(professional__isnull=True))
        .select_related("patient").order_by("created_at").first()
    )
