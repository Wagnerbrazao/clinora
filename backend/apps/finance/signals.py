from django.dispatch import receiver

from apps.core import events
from apps.scheduling.models import Appointment

from .services import receivable_for_appointment


@receiver(events.appointment_status_changed)
def on_appointment_completed(sender, appointment, previous_status, **kwargs):
    if appointment.status == Appointment.Status.COMPLETED:
        receivable_for_appointment(appointment)
