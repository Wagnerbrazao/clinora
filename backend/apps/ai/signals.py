from django.dispatch import receiver
from django.utils import timezone

from apps.core import events
from apps.core.utils import fmt_dt
from apps.scheduling.models import Appointment
from apps.scheduling.services import first_waitlist_match

from . import actions
from .actions import Proposal
from .agents import handle_inbound
from .models import Automation


@receiver(events.whatsapp_inbound)
def on_inbound(sender, conversation, message, **kwargs):
    handle_inbound(conversation)


@receiver(events.appointment_status_changed)
def on_canceled(sender, appointment, previous_status, **kwargs):
    """Horário liberado → sugere encaixar o primeiro da lista de espera."""
    if appointment.status != Appointment.Status.CANCELED or appointment.starts_at <= timezone.now():
        return
    if not Automation.objects.filter(clinic=appointment.clinic, trigger=Automation.Trigger.WAITLIST_FILL, active=True).exists():
        return
    entry = first_waitlist_match(appointment.clinic, appointment.professional)
    if entry:
        actions.propose(appointment.clinic, Proposal(
            "FILL_WAITLIST_SLOT", f"Encaixar {entry.patient.name} {fmt_dt(appointment.starts_at)}?",
            summary=f"Horário liberado com {appointment.professional.name}",
            reasoning=f"{appointment.patient.name} cancelou; {entry.patient.name} é a primeira da lista de espera.",
            payload={"waitlist_id": entry.id, "professional_id": appointment.professional_id, "starts_at": appointment.starts_at.isoformat()},
            dedupe_key=f"fill:{appointment.id}",
        ), "AUTOMATION")
