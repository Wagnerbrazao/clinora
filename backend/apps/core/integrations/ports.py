"""
Portas (interfaces) das integrações externas — o domínio depende delas, não dos fornecedores (DIP).
Novos fornecedores entram como novos adaptadores, sem mudar o domínio (OCP).
"""
from dataclasses import dataclass
from datetime import date
from typing import Protocol


class MessagingProvider(Protocol):
    name: str

    def send_text(self, to_phone: str, body: str) -> str | None:
        """Envia texto e retorna o id externo da mensagem."""


@dataclass
class ChargeRequest:
    amount_cents: int
    method: str  # PIX | BOLETO | CARD | LINK
    description: str
    due_date: date
    customer_name: str
    customer_cpf: str | None
    customer_email: str | None
    customer_phone: str | None
    reference: str


@dataclass
class ChargeResult:
    external_id: str
    pix_code: str | None = None
    boleto_url: str | None = None
    payment_url: str | None = None


class PaymentGateway(Protocol):
    name: str

    def create_charge(self, req: ChargeRequest) -> ChargeResult: ...

    def cancel_charge(self, external_id: str) -> None: ...


class InvoiceProvider(Protocol):
    name: str

    def issue(self, amount_cents: int, description: str, customer_name: str, customer_cpf: str | None) -> str:
        """Emite a NFS-e e retorna o número."""


class VideoProvider(Protocol):
    name: str

    def create_room(self, appointment_id: int) -> str: ...
