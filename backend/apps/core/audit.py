from .models import AuditLog


def audit(clinic, action: str, entity: str, entity_id="", *, user=None, actor: str | None = None, data=None):
    """Registra um evento na trilha de auditoria."""
    return AuditLog.objects.create(
        clinic=clinic,
        user=user if (user and user.is_authenticated) else None,
        actor=actor or (AuditLog.Actor.USER if user else AuditLog.Actor.SYSTEM),
        action=action,
        entity=entity,
        entity_id=str(entity_id or ""),
        data=data,
    )
