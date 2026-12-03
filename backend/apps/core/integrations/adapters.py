"""Adaptadores concretos das portas de integração."""
import itertools
import json
import logging
import urllib.request
import uuid
from datetime import date

from .ports import ChargeRequest, ChargeResult

log = logging.getLogger("clinora")


def _http_json(url: str, *, method="GET", headers=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json", **(headers or {})})
    with urllib.request.urlopen(req, timeout=20) as resp:  # noqa: S310 (URLs fixas de provedores)
        raw = resp.read()
        return json.loads(raw) if raw else {}


# ── WhatsApp ──────────────────────────────────────────────


class ConsoleMessaging:
    """Desenvolvimento: não envia nada, só registra no log."""

    name = "console"

    def send_text(self, to_phone: str, body: str) -> str | None:
        log.info("[WhatsApp console] → %s: %s", to_phone, body)
        return f"console-{uuid.uuid4().hex[:8]}"


class WhatsAppCloudMessaging:
    """API oficial do WhatsApp (Meta Cloud API)."""

    name = "whatsapp-cloud"

    def __init__(self, token: str, phone_number_id: str):
        self.token = token
        self.phone_number_id = phone_number_id

    def send_text(self, to_phone: str, body: str) -> str | None:
        res = _http_json(
            f"https://graph.facebook.com/v21.0/{self.phone_number_id}/messages",
            method="POST",
            headers={"Authorization": f"Bearer {self.token}"},
            body={"messaging_product": "whatsapp", "to": to_phone, "type": "text", "text": {"body": body}},
        )
        return (res.get("messages") or [{}])[0].get("id")


# ── Pagamentos ────────────────────────────────────────────


class SandboxGateway:
    """Gateway local: gera códigos fictícios; o pagamento é simulado pela tela."""

    name = "sandbox"

    def create_charge(self, req: ChargeRequest) -> ChargeResult:
        ext = f"sbx_{uuid.uuid4().hex[:8]}"
        value = f"{req.amount_cents / 100:.2f}"
        return ChargeResult(
            external_id=ext,
            pix_code=f"00020126580014BR.GOV.BCB.PIX0136{ext}52040000530398654{len(value):02d}{value}5802BR6009SAO PAULO6304ABCD" if req.method == "PIX" else None,
            boleto_url=f"https://sandbox.local/boleto/{ext}" if req.method == "BOLETO" else None,
            payment_url=f"https://sandbox.local/pagar/{ext}",
        )

    def cancel_charge(self, external_id: str) -> None:
        return None


class AsaasGateway:
    """Asaas: Pix, boleto, cartão e link de pagamento."""

    name = "asaas"
    BILLING = {"PIX": "PIX", "BOLETO": "BOLETO", "CARD": "CREDIT_CARD", "LINK": "UNDEFINED"}

    def __init__(self, api_key: str, base_url: str):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")

    def _call(self, path, method="GET", body=None):
        return _http_json(f"{self.base_url}{path}", method=method, headers={"access_token": self.api_key}, body=body)

    def create_charge(self, req: ChargeRequest) -> ChargeResult:
        customer = self._call("/customers", "POST", {
            "name": req.customer_name, "cpfCnpj": req.customer_cpf, "email": req.customer_email,
            "mobilePhone": req.customer_phone, "externalReference": req.reference,
        })
        payment = self._call("/payments", "POST", {
            "customer": customer["id"], "billingType": self.BILLING.get(req.method, "UNDEFINED"),
            "value": req.amount_cents / 100, "dueDate": req.due_date.isoformat(),
            "description": req.description, "externalReference": req.reference,
        })
        pix = self._call(f"/payments/{payment['id']}/pixQrCode")["payload"] if req.method == "PIX" else None
        return ChargeResult(payment["id"], pix, payment.get("bankSlipUrl"), payment.get("invoiceUrl"))

    def cancel_charge(self, external_id: str) -> None:
        self._call(f"/payments/{external_id}", "DELETE")


# ── NFS-e ─────────────────────────────────────────────────


class SandboxInvoices:
    name = "sandbox"
    _seq = itertools.count(1001)

    def issue(self, amount_cents, description, customer_name, customer_cpf) -> str:
        return f"NFS-{date.today().year}-{next(self._seq)}"


# ── Teleconsulta ──────────────────────────────────────────


class JitsiVideo:
    """Jitsi Meet público: sem cadastro. Troque por LiveKit/Daily em produção."""

    name = "jitsi"

    def create_room(self, appointment_id: int) -> str:
        return f"https://meet.jit.si/clinora-{appointment_id}-{uuid.uuid4().hex[:6]}"
