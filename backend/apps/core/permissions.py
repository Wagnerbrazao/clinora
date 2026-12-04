"""Cargos e permissões. O cargo define o padrão; cada usuário pode ter ajustes (grant/deny)."""
from rest_framework.permissions import BasePermission

PERMISSIONS = [
    "dashboard:read",
    "patients:read", "patients:write",
    "agenda:read", "agenda:write", "reception:operate",
    "records:read", "records:write", "records:delete", "documents:write",
    "quotes:read", "quotes:write",
    "inventory:read", "inventory:write",
    "finance:read", "finance:write", "cash:operate", "charges:read", "charges:write", "payouts:manage", "invoices:write",
    "commercial:read", "commercial:write", "campaigns:send",
    "whatsapp:read", "whatsapp:write",
    "ai:approve", "ai:configure",
    "forms:manage", "audit:read", "users:manage", "settings:manage",
]

ROLE_PERMISSIONS = {
    "ADMIN": list(PERMISSIONS),
    "RECEPTION": [
        "dashboard:read", "patients:read", "patients:write", "agenda:read", "agenda:write",
        "reception:operate", "quotes:read", "quotes:write", "inventory:read", "cash:operate",
        "charges:read", "charges:write", "commercial:read", "commercial:write", "whatsapp:read", "whatsapp:write",
        "ai:approve", "forms:manage",
    ],
    "PROFESSIONAL": [
        "dashboard:read", "patients:read", "agenda:read", "agenda:write", "records:read",
        "records:write", "documents:write", "quotes:read", "quotes:write", "inventory:read",
        "whatsapp:read", "forms:manage",
    ],
    "FINANCE": [
        "dashboard:read", "patients:read", "agenda:read", "finance:read", "finance:write",
        "cash:operate", "charges:read", "charges:write", "payouts:manage", "invoices:write", "quotes:read",
        "inventory:read", "inventory:write", "ai:approve", "audit:read",
    ],
}


def resolve_permissions(role: str, overrides: dict | None) -> list[str]:
    perms = set(ROLE_PERMISSIONS.get(role, []))
    overrides = overrides or {}
    perms |= set(overrides.get("grant", []))
    perms -= set(overrides.get("deny", []))
    return sorted(perms)


class HasClinicPermission(BasePermission):
    """
    Lê `required_permissions` da view: dict ação->permissão (ou str única).
    Ex.: required_permissions = {"list": "patients:read", "create": "patients:write"}
    """

    message = "Você não tem permissão para esta ação."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not getattr(user, "clinic_id", None):
            return False
        required = getattr(view, "required_permissions", None)
        if not required:
            return True
        if isinstance(required, str):
            needed = required
        else:
            action = getattr(view, "action", None) or request.method.lower()
            needed = required.get(action) or required.get("*")
        return needed is None or needed in user.permissions


def require(*perms: str):
    """Decorator para @action: define a permissão exigida pela ação extra."""

    def decorator(func):
        func.required_permission = perms[0] if len(perms) == 1 else perms
        return func

    return decorator
