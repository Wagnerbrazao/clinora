from django.conf import settings
from django.db import models


class TenantModel(models.Model):
    """Base de toda entidade de negócio: pertence a uma clínica (multi-tenant por linha)."""

    clinic = models.ForeignKey("accounts.Clinic", on_delete=models.CASCADE, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        abstract = True


class AuditLog(models.Model):
    """Trilha de auditoria (LGPD): quem fez o quê e quando — usuário, IA ou sistema."""

    class Actor(models.TextChoices):
        USER = "USER"
        AI = "AI"
        SYSTEM = "SYSTEM"

    clinic = models.ForeignKey("accounts.Clinic", on_delete=models.CASCADE, related_name="audit_logs")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    actor = models.CharField(max_length=10, choices=Actor.choices)
    action = models.CharField(max_length=60)
    entity = models.CharField(max_length=60)
    entity_id = models.CharField(max_length=60, blank=True, default="")
    data = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["clinic", "created_at"])]
