"""Caixa de entrada única do WhatsApp: equipe e IA no mesmo número."""
import logging

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.core import events
from apps.core.integrations import registry
from apps.core.utils import only_digits
from apps.patients.models import Patient

from .models import Conversation, Message

log = logging.getLogger("clinora")


def _conversation(clinic, phone: str, name: str, patient=None) -> Conversation:
    conv, created = Conversation.objects.get_or_create(clinic=clinic, phone=only_digits(phone), defaults={"contact_name": name, "patient": patient})
    if not created and patient and not conv.patient_id:
        conv.patient = patient
        conv.save(update_fields=["patient"])
    return conv


def _store(conv: Conversation, *, direction: str, author: str, body: str, author_name: str = "", external_id: str = "") -> Message:
    msg = Message.objects.create(conversation=conv, direction=direction, author=author, author_name=author_name, body=body, external_id=external_id or "")
    update = {"last_message_at": timezone.now()}
    if direction == Message.Direction.INBOUND:
        update.update(unread=F("unread") + 1, status=Conversation.Status.OPEN)
    Conversation.objects.filter(id=conv.id).update(**update)
    return msg


def send_in_conversation(conv: Conversation, body: str, *, author: str = Message.Author.STAFF, author_name: str = "") -> Message:
    external_id = registry.messaging().send_text(conv.phone, body)
    return _store(conv, direction=Message.Direction.OUTBOUND, author=author, author_name=author_name, body=body, external_id=external_id or "")


def send_to_phone(clinic, phone: str, name: str, body: str, *, author: str = Message.Author.SYSTEM, patient=None) -> Message:
    """Envio ativo (automação, campanha, IA): cria a conversa se não existir."""
    return send_in_conversation(_conversation(clinic, phone, name, patient), body, author=author)


@transaction.atomic
def receive(clinic, phone: str, name: str, body: str, external_id: str = "") -> Message:
    """Mensagem recebida (webhook da Meta ou simulador). Dispara o atendente de IA."""
    digits = only_digits(phone)
    patient = Patient.objects.filter(clinic=clinic, phone=digits).first()
    conv = _conversation(clinic, digits, patient.name if patient else name, patient)
    msg = _store(conv, direction=Message.Direction.INBOUND, author=Message.Author.CONTACT, body=body, external_id=external_id)
    transaction.on_commit(lambda: events.whatsapp_inbound.send(sender=Message, conversation=conv, message=msg))
    return msg
