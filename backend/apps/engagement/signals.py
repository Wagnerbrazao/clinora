from django.dispatch import receiver

from apps.core import events
from apps.scheduling.models import Appointment

from . import services
from .models import FormTemplate


@receiver(events.appointment_created)
def send_pre_visit_form(sender, appointment, **kwargs):
    if not services.automation_active(appointment.clinic, "PRE_VISIT_FORM"):
        return
    template = FormTemplate.objects.filter(clinic=appointment.clinic, active=True).order_by("created_at").first()
    if template:
        services.send_form(template, appointment.patient, appointment)


@receiver(events.appointment_status_changed)
def send_satisfaction_survey(sender, appointment, previous_status, **kwargs):
    if appointment.status == Appointment.Status.COMPLETED and services.automation_active(appointment.clinic, "SATISFACTION_SURVEY"):
        services.send_survey(appointment)
