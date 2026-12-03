"""Regras financeiras: lançamentos, caixa, cobranças, repasses, notas fiscais e resumo."""
from datetime import date, timedelta

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.accounts.services import verify_pin
from apps.core import events
from apps.core.audit import audit
from apps.core.exceptions import ConflictError, DomainError
from apps.core.integrations import registry
from apps.core.integrations.ports import ChargeRequest
from apps.core.utils import month_bounds
from apps.scheduling.models import Appointment

from .models import CashSession, Charge, Invoice, PaymentMethod, Payout, Transaction

T = Transaction


# ── Lançamentos ───────────────────────────────────────────


def mark_paid(tx: Transaction, method: str, user=None) -> Transaction:
    tx.status, tx.paid_at, tx.method = T.Status.PAID, timezone.now(), method
    tx.save(update_fields=["status", "paid_at", "method"])
    audit(tx.clinic, "pay", "Transaction", tx.id, user=user)
    return tx


def receivable_for_appointment(appt: Appointment) -> Transaction | None:
    """Ao concluir uma consulta com valor, gera a conta a receber (se ainda não houver)."""
    if appt.price_cents <= 0 or Transaction.objects.filter(appointment=appt, type=T.Type.INCOME).exists():
        return None
    return Transaction.objects.create(
        clinic=appt.clinic, type=T.Type.INCOME, category="Consultas",
        description=f"{appt.service.name if appt.service else 'Consulta'} · {appt.patient.name}",
        amount_cents=appt.price_cents, due_date=timezone.localdate(), patient=appt.patient,
        appointment=appt, professional=appt.professional,
    )


def monthly_summary(clinic, ref=None) -> dict:
    start, end = month_bounds(ref or timezone.now())
    paid_all = Transaction.objects.filter(clinic=clinic, status=T.Status.PAID).values("type").annotate(total=Sum("amount_cents"))
    totals = {r["type"]: r["total"] or 0 for r in paid_all}
    month = list(
        Transaction.objects.filter(clinic=clinic, due_date__gte=start.date(), due_date__lt=end.date())
        .exclude(status=T.Status.CANCELED).select_related("professional")
    )

    def total(pred):
        return sum(t.amount_cents for t in month if pred(t))

    income_paid = total(lambda t: t.type == "INCOME" and t.status == "PAID")
    income_forecast = total(lambda t: t.type == "INCOME")
    expense_paid = total(lambda t: t.type == "EXPENSE" and t.status == "PAID")
    by_category, by_professional = {}, {}
    for t in month:
        if t.type == "EXPENSE":
            by_category[t.category] = by_category.get(t.category, 0) + t.amount_cents
        elif t.professional:
            by_professional[t.professional.name] = by_professional.get(t.professional.name, 0) + t.amount_cents
    days = (end - start).days
    daily = []
    for i in range(days):
        d = (start + timedelta(days=i)).date()
        daily.append({
            "day": d.day,
            "income": total(lambda t, d=d: t.due_date == d and t.type == "INCOME" and t.status == "PAID"),
            "expense": total(lambda t, d=d: t.due_date == d and t.type == "EXPENSE" and t.status == "PAID"),
        })
    last = Transaction.objects.filter(clinic=clinic, status=T.Status.PAID).select_related("patient").order_by("-paid_at").first()
    return {
        "month": start.date().isoformat(),
        "balance": totals.get("INCOME", 0) - totals.get("EXPENSE", 0),
        "income_paid": income_paid,
        "income_forecast": income_forecast,
        "income_progress": round(income_paid * 100 / income_forecast) if income_forecast else 0,
        "expense_paid": expense_paid,
        "expense_forecast": total(lambda t: t.type == "EXPENSE"),
        "expense_ratio": round(expense_paid * 100 / income_paid) if income_paid else 0,
        "overdue": total(lambda t: t.type == "INCOME" and t.status == "PENDING" and t.due_date < timezone.localdate()),
        "by_category": by_category,
        "by_professional": by_professional,
        "daily": daily,
        "last_movement": {"description": last.description, "patient": last.patient.name if last.patient else None,
                          "amount_cents": last.amount_cents, "type": last.type, "paid_at": last.paid_at} if last else None,
    }


# ── Caixa ─────────────────────────────────────────────────


def current_cash(clinic) -> dict | None:
    session = CashSession.objects.filter(clinic=clinic, status=CashSession.Status.OPEN).first()
    if not session:
        return None
    txs = list(session.transactions.select_related("patient").order_by("-created_at"))
    by_method: dict[str, int] = {}
    for t in txs:
        sign = 1 if t.type == "INCOME" else -1
        by_method[t.method or "OUTRO"] = by_method.get(t.method or "OUTRO", 0) + sign * t.amount_cents
    return {"session": session, "transactions": txs, "by_method": by_method,
            "expected_cash": session.opening_cents + by_method.get(PaymentMethod.CASH, 0)}


def open_cash(clinic, user, opening_cents: int, pin: str) -> CashSession:
    verify_pin(user, pin)
    if CashSession.objects.filter(clinic=clinic, status=CashSession.Status.OPEN).exists():
        raise DomainError("Já existe um caixa aberto")
    s = CashSession.objects.create(clinic=clinic, opened_by=user, opening_cents=opening_cents)
    audit(clinic, "open", "CashSession", s.id, user=user, data={"opening_cents": opening_cents})
    return s


def close_cash(clinic, user, closing_cents: int, pin: str) -> dict:
    verify_pin(user, pin)
    cur = current_cash(clinic)
    if not cur:
        raise DomainError("Nenhum caixa aberto")
    s = cur["session"]
    s.status, s.closed_at, s.closing_cents = CashSession.Status.CLOSED, timezone.now(), closing_cents
    s.save()
    diff = closing_cents - cur["expected_cash"]
    audit(clinic, "close", "CashSession", s.id, user=user, data={"closing_cents": closing_cents, "expected": cur["expected_cash"], "difference": diff})
    return {"id": s.id, "expected_cash": cur["expected_cash"], "closing_cents": closing_cents, "difference": diff}


@transaction.atomic
def receive_at_cash(clinic, user, appt: Appointment, method: str, amount_cents: int | None = None) -> Transaction:
    session = CashSession.objects.filter(clinic=clinic, status=CashSession.Status.OPEN).first()
    if not session:
        raise DomainError("Abra o caixa antes de receber")
    if Transaction.objects.filter(appointment=appt, type=T.Type.INCOME, status=T.Status.PAID).exists():
        raise ConflictError("Esta consulta já foi recebida")
    value = amount_cents if amount_cents is not None else appt.price_cents
    if value <= 0:
        raise DomainError("Consulta sem valor")
    tx = Transaction.objects.filter(appointment=appt, type=T.Type.INCOME, status=T.Status.PENDING).first() or Transaction(
        clinic=clinic, type=T.Type.INCOME, category="Consultas",
        description=f"{appt.service.name if appt.service else 'Consulta'} · {appt.patient.name}",
        due_date=timezone.localdate(), patient=appt.patient, appointment=appt, professional=appt.professional,
    )
    tx.amount_cents, tx.status, tx.paid_at, tx.method, tx.cash_session = value, T.Status.PAID, timezone.now(), method, session
    tx.save()
    audit(clinic, "receive", "Transaction", tx.id, user=user, data={"method": method, "value": value})
    return tx


# ── Cobranças ─────────────────────────────────────────────


@transaction.atomic
def create_charge(clinic, *, patient, amount_cents: int, method: str, description: str, due_date: date | None = None,
                  appointment=None, installments: int = 1, user=None, actor: str | None = None) -> Charge:
    if method == PaymentMethod.CASH:
        raise DomainError("Dinheiro é recebido no caixa, não por cobrança")
    if patient.clinic_id != clinic.id:
        raise DomainError("Paciente inválido", 404)
    due = due_date or timezone.localdate() + timedelta(days=3)
    tx = Transaction.objects.create(
        clinic=clinic, type=T.Type.INCOME, category="Consultas", description=description, amount_cents=amount_cents,
        due_date=due, method=method, patient=patient, appointment=appointment,
        professional=appointment.professional if appointment else None,
    )
    gateway = registry.payments()
    result = gateway.create_charge(ChargeRequest(
        amount_cents=amount_cents, method=method, description=description, due_date=due, customer_name=patient.name,
        customer_cpf=patient.cpf or None, customer_email=patient.email or None, customer_phone=patient.phone or None,
        reference=str(tx.id),
    ))
    charge = Charge.objects.create(
        clinic=clinic, patient=patient, appointment=appointment, transaction=tx, amount_cents=amount_cents,
        method=method, description=description, due_date=due, installments=installments, gateway=gateway.name,
        external_id=result.external_id, pix_code=result.pix_code or "", boleto_url=result.boleto_url or "",
        payment_url=result.payment_url or "",
    )
    audit(clinic, "create", "Charge", charge.id, user=user, actor=actor, data={"amount_cents": amount_cents, "method": method})
    return charge


@transaction.atomic
def charge_paid(charge: Charge, user=None, actor: str | None = None) -> Charge:
    if charge.status == Charge.Status.PAID:
        return charge
    charge.status, charge.paid_at = Charge.Status.PAID, timezone.now()
    charge.save(update_fields=["status", "paid_at"])
    if charge.transaction:
        mark_paid(charge.transaction, charge.method, user)
    audit(charge.clinic, "paid", "Charge", charge.id, user=user, actor=actor)
    transaction.on_commit(lambda: events.charge_paid.send(sender=Charge, charge=charge))
    return charge


def cancel_charge(charge: Charge, user) -> Charge:
    if charge.external_id:
        try:
            registry.payments().cancel_charge(charge.external_id)
        except Exception:  # noqa: BLE001 — cancelamento remoto é melhor esforço
            pass
    if charge.transaction:
        charge.transaction.status = T.Status.CANCELED
        charge.transaction.save(update_fields=["status"])
    charge.status = Charge.Status.CANCELED
    charge.save(update_fields=["status"])
    audit(charge.clinic, "cancel", "Charge", charge.id, user=user)
    return charge


def mark_overdue_charges() -> int:
    return Charge.objects.filter(status=Charge.Status.PENDING, due_date__lt=timezone.localdate()).update(status=Charge.Status.OVERDUE)


# ── Repasses ─────────────────────────────────────────────


def payout_preview(clinic, start: date, end: date) -> list[dict]:
    from apps.scheduling.models import Professional

    rows = []
    for p in Professional.objects.filter(clinic=clinic):
        appts = Appointment.objects.filter(professional=p, status=Appointment.Status.COMPLETED, starts_at__date__gte=start, starts_at__date__lte=end)
        gross = appts.aggregate(s=Sum("price_cents"))["s"] or 0
        rows.append({"professional": p.id, "name": p.name, "appointments": appts.count(), "gross_cents": gross,
                     "percent": p.payout_percent, "amount_cents": round(gross * p.payout_percent / 100)})
    return rows


@transaction.atomic
def create_payout(clinic, user, professional_id: int, start: date, end: date) -> Payout:
    row = next((r for r in payout_preview(clinic, start, end) if r["professional"] == professional_id), None)
    if not row:
        raise DomainError("Profissional não encontrado", 404)
    if row["amount_cents"] <= 0:
        raise DomainError("Nada a repassar no período")
    payout = Payout.objects.create(clinic=clinic, professional_id=professional_id, period_start=start, period_end=end,
                                   gross_cents=row["gross_cents"], percent=row["percent"], amount_cents=row["amount_cents"])
    Transaction.objects.create(clinic=clinic, type=T.Type.EXPENSE, category="Repasses", description=f"Repasse {row['name']}",
                               amount_cents=row["amount_cents"], due_date=timezone.localdate(), professional_id=professional_id, payout=payout)
    audit(clinic, "create", "Payout", payout.id, user=user)
    return payout


def pay_payout(payout: Payout, user) -> Payout:
    payout.transactions.update(status=T.Status.PAID, paid_at=timezone.now(), method=PaymentMethod.PIX)
    payout.status, payout.paid_at = Payout.Status.PAID, timezone.now()
    payout.save(update_fields=["status", "paid_at"])
    audit(payout.clinic, "paid", "Payout", payout.id, user=user)
    return payout


# ── Nota fiscal ──────────────────────────────────────────


def issue_invoice(tx: Transaction, user) -> Invoice:
    if tx.type != T.Type.INCOME:
        raise DomainError("Nota fiscal só para entradas")
    if tx.invoices.filter(status=Invoice.Status.ISSUED).exists():
        raise DomainError("Nota já emitida")
    provider = registry.invoices()
    inv = Invoice.objects.create(clinic=tx.clinic, transaction=tx, patient=tx.patient, amount_cents=tx.amount_cents,
                                 description=tx.description, provider=provider.name)
    try:
        inv.number = provider.issue(tx.amount_cents, tx.description, tx.patient.name if tx.patient else "Consumidor",
                                    tx.patient.cpf if tx.patient else None)
        inv.status, inv.issued_at = Invoice.Status.ISSUED, timezone.now()
        audit(tx.clinic, "issue", "Invoice", inv.id, user=user)
    except Exception as e:  # noqa: BLE001
        inv.status, inv.error = Invoice.Status.ERROR, str(e)
    inv.save()
    return inv
