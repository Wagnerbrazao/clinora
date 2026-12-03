"""
Composition root das integrações: escolhe o adaptador real quando há credenciais,
e o adaptador local caso contrário. Os testes podem trocar via `override()`.
"""
from functools import lru_cache

from django.conf import settings

from . import adapters
from .ports import InvoiceProvider, MessagingProvider, PaymentGateway, VideoProvider

_overrides: dict[str, object] = {}


def override(kind: str, instance) -> None:
    _overrides[kind] = instance


@lru_cache
def _messaging() -> MessagingProvider:
    if settings.WHATSAPP_TOKEN and settings.WHATSAPP_PHONE_NUMBER_ID:
        return adapters.WhatsAppCloudMessaging(settings.WHATSAPP_TOKEN, settings.WHATSAPP_PHONE_NUMBER_ID)
    return adapters.ConsoleMessaging()


@lru_cache
def _payments() -> PaymentGateway:
    if settings.ASAAS_API_KEY:
        return adapters.AsaasGateway(settings.ASAAS_API_KEY, settings.ASAAS_BASE_URL)
    return adapters.SandboxGateway()


def messaging() -> MessagingProvider:
    return _overrides.get("messaging") or _messaging()


def payments() -> PaymentGateway:
    return _overrides.get("payments") or _payments()


def invoices() -> InvoiceProvider:
    return _overrides.get("invoices") or adapters.SandboxInvoices()


def video() -> VideoProvider:
    return _overrides.get("video") or adapters.JitsiVideo()
