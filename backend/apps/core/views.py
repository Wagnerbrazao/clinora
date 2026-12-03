from rest_framework import viewsets

from .permissions import HasClinicPermission


class TenantMixin:
    """Isola os dados por clínica e checa permissões (inclusive em @action com @require)."""

    permission_classes = [HasClinicPermission]
    required_permissions: dict | str | None = None

    @property
    def clinic(self):
        return self.request.user.clinic

    def get_queryset(self):
        return super().get_queryset().filter(clinic=self.request.user.clinic)

    def perform_create(self, serializer):
        serializer.save(clinic=self.request.user.clinic)

    def check_permissions(self, request):
        super().check_permissions(request)
        handler = getattr(self, self.action, None) if getattr(self, "action", None) else None
        needed = getattr(handler, "required_permission", None)
        if needed:
            needed = (needed,) if isinstance(needed, str) else needed
            if not all(p in request.user.permissions for p in needed):
                self.permission_denied(request, message="Você não tem permissão para esta ação.")


class TenantViewSet(TenantMixin, viewsets.ModelViewSet):
    pass


class TenantReadOnlyViewSet(TenantMixin, viewsets.ReadOnlyModelViewSet):
    pass


def crud_permissions(read: str, write: str) -> dict:
    return {
        "list": read, "retrieve": read,
        "create": write, "update": write, "partial_update": write, "destroy": write,
    }
