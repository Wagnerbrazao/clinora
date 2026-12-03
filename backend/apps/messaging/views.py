from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.models import Clinic
from apps.core.permissions import require
from apps.core.views import TenantMixin, TenantViewSet, crud_permissions

from . import services
from .models import Conversation, KnowledgeEntry, Message


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ["id", "direction", "author", "author_name", "body", "created_at"]


class ConversationSerializer(serializers.ModelSerializer):
    last_message = serializers.SerializerMethodField()
    patient_name = serializers.CharField(source="patient.name", read_only=True, default=None)

    class Meta:
        model = Conversation
        fields = ["id", "phone", "contact_name", "patient", "patient_name", "lead", "status", "ai_enabled", "unread", "last_message_at", "last_message"]
        read_only_fields = ["id", "phone", "contact_name", "patient", "lead", "unread", "last_message_at"]

    def get_last_message(self, c):
        m = c.messages.order_by("-created_at").first()
        return MessageSerializer(m).data if m else None


class KnowledgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = KnowledgeEntry
        fields = ["id", "title", "content", "created_at"]


class ConversationViewSet(TenantMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    queryset = Conversation.objects.select_related("patient")
    serializer_class = ConversationSerializer
    required_permissions = {"list": "whatsapp:read", "retrieve": "whatsapp:read", "partial_update": "whatsapp:write"}
    filterset_fields = ["status"]
    search_fields = ["contact_name", "phone"]
    http_method_names = ["get", "post", "patch"]

    def retrieve(self, request, *args, **kwargs):
        conv = self.get_object()
        if conv.unread:
            conv.unread = 0
            conv.save(update_fields=["unread"])
        data = self.get_serializer(conv).data
        data["messages"] = MessageSerializer(conv.messages.all()[:300], many=True).data
        return Response(data)

    @action(detail=True, methods=["post"])
    @require("whatsapp:write")
    def send(self, request, pk=None):
        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"detail": "Mensagem vazia"}, status=400)
        msg = services.send_in_conversation(self.get_object(), body, author=Message.Author.STAFF, author_name=request.user.name)
        return Response(MessageSerializer(msg).data, status=201)

    @action(detail=False, methods=["post"])
    @require("whatsapp:write")
    def simulate(self, request):
        """Simula uma mensagem do paciente — para testar o atendimento da IA sem número real."""
        d = request.data
        msg = services.receive(self.clinic, d.get("phone", ""), d.get("name", "Contato"), d.get("body", ""))
        return Response({"conversation": msg.conversation_id, "message": msg.id}, status=201)


class KnowledgeViewSet(TenantViewSet):
    queryset = KnowledgeEntry.objects.all()
    serializer_class = KnowledgeSerializer
    required_permissions = crud_permissions("whatsapp:read", "ai:configure")


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def whatsapp_webhook(request, slug: str):
    """Webhook da Meta (WhatsApp Cloud API). URL: /api/webhooks/whatsapp/<slug-da-clinica>/"""
    if request.method == "GET":
        p = request.query_params
        if p.get("hub.mode") == "subscribe" and p.get("hub.verify_token") == settings.WHATSAPP_VERIFY_TOKEN:
            return HttpResponse(p.get("hub.challenge", ""))
        return HttpResponse(status=403)
    clinic = get_object_or_404(Clinic, slug=slug)
    for entry in request.data.get("entry", []):
        for change in entry.get("changes", []):
            value = change.get("value", {})
            names = {c.get("wa_id"): c.get("profile", {}).get("name") for c in value.get("contacts", [])}
            for m in value.get("messages", []):
                if m.get("type") == "text":
                    services.receive(clinic, m["from"], names.get(m["from"]) or m["from"], m["text"]["body"], m.get("id", ""))
    return Response({"ok": True})
