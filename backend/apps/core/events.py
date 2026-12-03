"""Eventos de domínio: módulos reagem uns aos outros sem se importar diretamente."""
from django.dispatch import Signal

# kwargs: appointment, previous_status
appointment_status_changed = Signal()
# kwargs: appointment
appointment_created = Signal()
# kwargs: conversation, message
whatsapp_inbound = Signal()
# kwargs: charge
charge_paid = Signal()
