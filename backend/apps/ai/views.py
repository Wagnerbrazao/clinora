from datetime import datetime

from django.conf import settings
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response

from apps.core.integrations import registry
from apps.core.permissions import HasClinicPermission, require
from apps.core.views import TenantMixin

from . import actions, automations
from .assistant import Assistant, explain_finance as explain
from .llm import claude
from .models import AiAction, Automation


class AiActionSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    decided_by_name = serializers.CharField(source="decided_by.name", read_only=True, default=None)

    class Meta:
        model = AiAction
        fields = [
            "id", "kind", "title", "summary", "reasoning", "payload", "status", "status_label", "source", "model",
            "input_tokens", "output_tokens", "cost_micro_usd", "duration_ms", "decided_by_name", "decided_at",
            "executed_at", "result", "error", "created_at",
        ]


class AutomationSerializer(serializers.ModelSerializer):
    trigger_label = serializers.CharField(source="get_trigger_display", read_only=True)

    class Meta:
        model = Automation
        fields = ["id", "name", "trigger", "trigger_label", "description", "config", "active", "last_run_at"]
        read_only_fields = ["id", "trigger", "last_run_at"]


class AiActionViewSet(TenantMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Fila de aprovação das ações da IA ('Aguardando você')."""

    queryset = AiAction.objects.select_related("decided_by")
    serializer_class = AiActionSerializer
    required_permissions = "ai:approve"
    filterset_fields = ["status", "kind", "source"]

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return Response(self.get_serializer(actions.approve(self.get_object(), request.user, request.data.get("edits"))).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return Response(self.get_serializer(actions.reject(self.get_object(), request.user)).data)


class AutomationViewSet(TenantMixin, mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    queryset = Automation.objects.all()
    serializer_class = AutomationSerializer
    required_permissions = {"list": "ai:approve", "partial_update": "ai:configure", "update": "ai:configure", "run": "ai:configure"}
    http_method_names = ["get", "patch", "post"]

    @action(detail=False, methods=["post"])
    @require("ai:configure")
    def run(self, request):
        return Response({"created": automations.run_clinic(self.clinic)})


@api_view(["GET"])
@permission_classes([HasClinicPermission])
def stats(request):
    return Response(actions.stats(request.user.clinic))


@api_view(["GET"])
@permission_classes([HasClinicPermission])
def status_view(request):
    c = claude()
    return Response({"llm": c.available, "model": c.model if c.available else None,
                     "messaging": registry.messaging().name, "payments": registry.payments().name})


@api_view(["POST"])
@permission_classes([HasClinicPermission])
def assistant(request):
    command = (request.data.get("command") or "").strip()
    if not command:
        return Response({"detail": "Escreva o pedido"}, status=400)
    result = Assistant(request.user.clinic, request.user).run(command)
    return Response({"reply": result["reply"], "actions": AiActionSerializer(result["actions"], many=True).data})


@api_view(["POST"])
@permission_classes([HasClinicPermission])
def explain_finance(request):
    from apps.finance.services import monthly_summary

    if "finance:read" not in request.user.permissions:
        return Response({"detail": "Sem permissão"}, status=403)
    month = request.data.get("month")
    summary = monthly_summary(request.user.clinic, month or None)
    return Response({"text": explain(request.user.clinic, summary)})
