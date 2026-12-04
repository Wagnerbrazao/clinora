"""Testes de fluxo ponta a ponta pela API (Controller → Service → Model)."""
from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.services import signup
from apps.ai.actions import Proposal, propose
from apps.ai.models import AiAction
from apps.messaging.models import Conversation
from apps.patients.models import Patient
from apps.scheduling.models import Appointment, Professional, Service, WaitlistEntry

pytestmark = pytest.mark.django_db


def _future(days=2, hour=10):
    """Data futura num dia de atendimento (a clínica padrão não abre domingo)."""
    d = timezone.localtime() + timedelta(days=days)
    while d.weekday() == 6:
        d += timedelta(days=1)
    return d.replace(hour=hour, minute=0, second=0, microsecond=0)


@pytest.fixture
def ctx():
    user = signup("Clínica Teste", "Dona", "dona@teste.dev", "senha12345")
    user.set_pin("4321")
    user.save()
    clinic = user.clinic
    pro = Professional.objects.create(clinic=clinic, name="Dr. X", specialty="Clínica")
    svc = Service.objects.create(clinic=clinic, name="Consulta", duration_min=30, price_cents=20000, return_in_days=30)
    patient = Patient.objects.create(clinic=clinic, name="Maria Souza", phone="11999990000")
    api = APIClient()
    api.force_authenticate(user)
    return {"user": user, "clinic": clinic, "pro": pro, "svc": svc, "patient": patient, "api": api}


def _book(c, when, patient=None):
    return c["api"].post("/api/appointments", {"patient": (patient or c["patient"]).id, "professional": c["pro"].id,
                                                "service": c["svc"].id, "starts_at": when.isoformat()}, format="json")


def test_login_and_me():
    signup("Clínica L", "Lia", "lia@teste.dev", "senha12345")
    api = APIClient()
    r = api.post("/api/auth/login", {"email": "lia@teste.dev", "password": "senha12345"}, format="json")
    assert r.status_code == 200
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")
    me = api.get("/api/auth/me")
    assert me.data["clinic"]["name"] == "Clínica L"


def test_overlap_conflict(ctx):
    when = _future()
    assert _book(ctx, when).status_code == 201
    other = Patient.objects.create(clinic=ctx["clinic"], name="João", phone="11888880000")
    r = _book(ctx, when + timedelta(minutes=15), other)
    assert r.status_code == 409


def test_status_state_machine_and_receivable(ctx):
    appt_id = _book(ctx, _future()).data["id"]
    api = ctx["api"]
    for st in ["CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "COMPLETED"]:
        r = api.post(f"/api/appointments/{appt_id}/status", {"status": st}, format="json")
        assert r.status_code == 200, (st, r.data)
    # não pode voltar de concluída para agendada
    assert api.post(f"/api/appointments/{appt_id}/status", {"status": "SCHEDULED"}, format="json").status_code >= 400
    ctx["patient"].refresh_from_db()
    assert ctx["patient"].return_due_at is not None


def test_tenant_isolation(ctx):
    other_user = signup("Outra Clínica", "Beto", "beto@teste.dev", "senha12345")
    api = APIClient()
    api.force_authenticate(other_user)
    assert api.get("/api/patients").data == [] or all(p["id"] != ctx["patient"].id for p in api.get("/api/patients").data)
    assert api.get(f"/api/patients/{ctx['patient'].id}").status_code == 404


def test_professional_role_cannot_read_finance(ctx):
    from apps.accounts.models import User

    rec = User.objects.create_user(email="rec@teste.dev", password="x12345678", name="Rec", clinic=ctx["clinic"], role=User.Role.PROFESSIONAL)
    api = APIClient()
    api.force_authenticate(rec)
    assert api.get("/api/finance/summary").status_code == 403
    assert api.get("/api/patients").status_code == 200
    assert api.get("/api/dashboard").data["revenue"] is None
    assert all("payout_percent" not in p for p in api.get("/api/professionals").data)


def test_reception_sees_cash_and_charges_but_not_finance(ctx):
    from apps.accounts.models import User

    rec = User.objects.create_user(email="rita@teste.dev", password="x12345678", name="Rita", clinic=ctx["clinic"], role=User.Role.RECEPTION)
    api = APIClient()
    api.force_authenticate(rec)
    assert api.get("/api/finance/summary").status_code == 403
    assert api.get("/api/transactions").status_code == 403
    assert api.get("/api/invoices").status_code == 403
    assert api.get("/api/payouts").status_code == 403
    assert api.get("/api/charges").status_code == 200
    assert api.get("/api/finance/cash").status_code == 200
    assert api.get("/api/dashboard").data["revenue"] is None


def test_approval_queue_approve_executes(ctx):
    action = propose(ctx["clinic"], Proposal("SEND_MESSAGE", "Mensagem teste", {
        "patient_id": ctx["patient"].id, "phone": ctx["patient"].phone, "name": ctx["patient"].name, "body": "Olá!"}), "ASSISTANT")
    assert action.status == AiAction.Status.PROPOSED
    # mesma proposta com a mesma chave não duplica
    again = propose(ctx["clinic"], Proposal("SEND_MESSAGE", "dup", {"body": "x"}, dedupe_key="k1"), "ASSISTANT")
    assert propose(ctx["clinic"], Proposal("SEND_MESSAGE", "dup", {"body": "x"}, dedupe_key="k1"), "ASSISTANT") is None
    assert again is not None
    r = ctx["api"].post(f"/api/ai/actions/{action.id}/approve", {"edits": {"body": "Olá, Maria!"}}, format="json")
    assert r.status_code == 200 and r.data["status"] == "EXECUTED", r.data
    conv = Conversation.objects.get(clinic=ctx["clinic"], phone=ctx["patient"].phone)
    assert conv.messages.last().body == "Olá, Maria!"


def test_reject(ctx):
    action = propose(ctx["clinic"], Proposal("SEND_MESSAGE", "x", {"body": "x"}), "ASSISTANT")
    r = ctx["api"].post(f"/api/ai/actions/{action.id}/reject")
    assert r.data["status"] == "REJECTED"


def test_cancel_proposes_waitlist_fill(ctx, django_capture_on_commit_callbacks):
    appt_id = _book(ctx, _future()).data["id"]
    waiting = Patient.objects.create(clinic=ctx["clinic"], name="Ana Espera", phone="11777770000")
    WaitlistEntry.objects.create(clinic=ctx["clinic"], patient=waiting, professional=ctx["pro"])
    with django_capture_on_commit_callbacks(execute=True):
        r = ctx["api"].post(f"/api/appointments/{appt_id}/status", {"status": "CANCELED"}, format="json")
    assert r.status_code == 200
    assert AiAction.objects.filter(clinic=ctx["clinic"], kind="FILL_WAITLIST_SLOT").exists()


def test_public_booking_creates_patient_and_lead(ctx):
    api = APIClient()
    slug = ctx["clinic"].slug
    day = _future(3).date()
    slots = api.get(f"/api/public/clinics/{slug}/slots", {"professional": ctx["pro"].id, "date": day.isoformat()}).data
    assert slots
    r = api.post(f"/api/public/clinics/{slug}/book", {"name": "Novo Paciente", "phone": "11955554444", "professional": ctx["pro"].id,
                                                       "service": ctx["svc"].id, "starts_at": slots[0]}, format="json")
    assert r.status_code == 201, r.data
    assert Appointment.objects.get(clinic=ctx["clinic"], booked_online=True).patient.name == "Novo Paciente"


def test_whatsapp_inbound_rule_agent_proposes_reply(ctx, django_capture_on_commit_callbacks):
    with django_capture_on_commit_callbacks(execute=True):
        r = ctx["api"].post("/api/conversations/simulate", {"phone": "11944443333", "name": "Paulo", "body": "Quero marcar uma consulta"}, format="json")
    assert r.status_code in (200, 201), r.data
    assert AiAction.objects.filter(clinic=ctx["clinic"], kind="REPLY_WHATSAPP").exists()


def test_automations_run(ctx):
    _book(ctx, timezone.localtime() + timedelta(hours=5))
    r = ctx["api"].post("/api/ai/automations/run")
    assert r.status_code == 200 and r.data["created"] >= 1
    assert AiAction.objects.filter(kind="CONFIRM_APPOINTMENT").exists()


def test_signed_record_is_immutable(ctx):
    api = ctx["api"]
    rec = api.post("/api/records", {"patient": ctx["patient"].id, "professional": ctx["pro"].id, "subjective": "Dor"}, format="json")
    assert rec.status_code == 201, rec.data
    assert api.post(f"/api/records/{rec.data['id']}/sign", {"pin": "0000"}, format="json").status_code >= 400
    assert api.post(f"/api/records/{rec.data['id']}/sign", {"pin": "4321"}, format="json").status_code == 200
    assert api.patch(f"/api/records/{rec.data['id']}", {"subjective": "mudou"}, format="json").status_code >= 400


def test_finance_summary_month_formats(ctx):
    for m in ["2026-11", "2026-11-15", "2026-11-15T12:00:00"]:
        assert ctx["api"].get("/api/finance/summary", {"month": m}).status_code == 200, m


def test_payout_bad_input_is_400(ctx):
    assert ctx["api"].post("/api/payouts", {}, format="json").status_code == 400


def test_campaign_preview_audience(ctx):
    r = ctx["api"].post("/api/campaigns/preview-audience", {"audience": {}}, format="json")
    assert r.status_code == 200 and r.data["count"] == 1


def test_no_slots_on_closed_days(ctx):
    from datetime import date as d

    day = d.today() + timedelta(days=1)
    while day.weekday() != 6:  # próximo domingo
        day += timedelta(days=1)
    api = APIClient()
    r = api.get(f"/api/public/clinics/{ctx['clinic'].slug}/slots", {"professional": ctx["pro"].id, "date": day.isoformat()})
    assert r.status_code == 200 and r.data == []
    ctx["clinic"].working_days = list(range(7))
    ctx["clinic"].save()
    assert api.get(f"/api/public/clinics/{ctx['clinic'].slug}/slots", {"professional": ctx["pro"].id, "date": day.isoformat()}).data


def test_explain_finance_fallback_is_readable(ctx):
    r = ctx["api"].post("/api/ai/explain-finance", {}, format="json")
    assert r.status_code == 200 and "{" not in r.data["text"] and "R$" in r.data["text"]
