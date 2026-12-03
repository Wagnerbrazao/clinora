from django.db import models

from apps.core.models import TenantModel


class Conversation(TenantModel):
    """Conversa de WhatsApp — equipe e IA atendem no mesmo número da clínica."""

    class Status(models.TextChoices):
        OPEN = "OPEN", "Aberta"
        PENDING = "PENDING", "Aguardando equipe"
        CLOSED = "CLOSED", "Encerrada"

    phone = models.CharField(max_length=20)
    contact_name = models.CharField(max_length=150)
    patient = models.ForeignKey("patients.Patient", null=True, blank=True, on_delete=models.SET_NULL, related_name="conversations")
    lead = models.ForeignKey("commercial.Lead", null=True, blank=True, on_delete=models.SET_NULL, related_name="conversations")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    ai_enabled = models.BooleanField(default=True)
    unread = models.PositiveIntegerField(default=0)
    last_message_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-last_message_at"]
        constraints = [models.UniqueConstraint(fields=["clinic", "phone"], name="uniq_conversation_phone")]


class Message(models.Model):
    class Direction(models.TextChoices):
        INBOUND = "INBOUND"
        OUTBOUND = "OUTBOUND"

    class Author(models.TextChoices):
        CONTACT = "CONTACT", "Contato"
        STAFF = "STAFF", "Equipe"
        AI = "AI", "IA"
        SYSTEM = "SYSTEM", "Sistema"

    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name="messages")
    direction = models.CharField(max_length=10, choices=Direction.choices)
    author = models.CharField(max_length=10, choices=Author.choices)
    author_name = models.CharField(max_length=120, blank=True)
    body = models.TextField()
    external_id = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class KnowledgeEntry(TenantModel):
    """Base de conhecimento da clínica usada pela IA (convênios, preparo de exames, endereço...)."""

    title = models.CharField(max_length=120)
    content = models.TextField()

    class Meta:
        ordering = ["title"]
