"""Engajamento do paciente: anamnese pré-consulta, NPS e agendamento online."""
from django.conf import settings
from django.db import transaction
from django.db.models import Avg, Count, Q
from django.utils import timezone

from apps.core.exceptions import DomainError
from apps.patients.services import find_or_create_by_phone
from apps.scheduling import services as scheduling
from apps.scheduling.models import Appointment

from .models import FormResponse, FormTemplate, SurveyResponse


def public_url(path: str) -> str:
    return f"{settings.WEB_PUBLIC_URL.rstrip('/')}{path}"


def automation_active(clinic, trigger: str) -> bool:
    from apps.ai.models import Automation

    return Automation.objects.filter(clinic=clinic, trigger=trigger, active=True).exists()


def send_form(template: FormTemplate, patient, appointment: Appointment | None = None) -> FormResponse:
    from apps.messaging.services import send_to_phone

    resp = FormResponse.objects.create(clinic=template.clinic, template=template, patient=patient, appointment=appointment)
    if patient.phone:
        send_to_phone(template.clinic, patient.phone, patient.name,
                      f"Olá, {patient.first_name}! Para agilizar seu atendimento, preencha antes da consulta: {public_url(f'/formulario/{resp.token}')}",
                      author="SYSTEM", patient=patient)
    return resp


def submit_form(resp: FormResponse, answers: dict, signed_name: str, ip: str | None) -> FormResponse:
    if resp.submitted_at:
        raise DomainError("Formulário já enviado")
    for f in resp.template.fields:
        if f.get("required") and not answers.get(f["id"]):
            raise DomainError(f"Preencha: {f['label']}")
    resp.answers, resp.signed_name, resp.signed_ip, resp.submitted_at = answers, signed_name, ip, timezone.now()
    resp.save()
    return resp


def send_survey(appt: Appointment) -> SurveyResponse | None:
    from apps.messaging.services import send_to_phone

    if hasattr(appt, "survey"):
        return None
    survey = SurveyResponse.objects.create(clinic=appt.clinic, patient=appt.patient, appointment=appt, professional=appt.professional)
    if appt.patient.phone:
        send_to_phone(appt.clinic, appt.patient.phone, appt.patient.name,
                      f"Oi, {appt.patient.first_name}! De 0 a 10, quanto você recomendaria a {appt.clinic.name}? Responda aqui: {public_url(f'/pesquisa/{survey.token}')}",
                      author="SYSTEM", patient=appt.patient)
    return survey


def answer_survey(survey: SurveyResponse, score: int, comment: str) -> SurveyResponse:
    if survey.answered_at:
        raise DomainError("Pesquisa já respondida")
    if not 0 <= score <= 10:
        raise DomainError("Nota de 0 a 10")
    survey.score, survey.comment, survey.answered_at = score, comment, timezone.now()
    survey.save()
    return survey


def nps(clinic) -> dict:
    """NPS = % promotores (9-10) − % detratores (0-6), geral e por profissional."""

    def calc(qs):
        agg = qs.aggregate(n=Count("id"), prom=Count("id", filter=Q(score__gte=9)), det=Count("id", filter=Q(score__lte=6)), avg=Avg("score"))
        n = agg["n"] or 0
        return {"responses": n, "nps": round((agg["prom"] - agg["det"]) * 100 / n) if n else None, "average": round(agg["avg"] or 0, 1)}

    answered = SurveyResponse.objects.filter(clinic=clinic, score__isnull=False)
    by_prof = []
    for row in answered.values("professional__id", "professional__name").distinct():
        by_prof.append({"professional": row["professional__name"], **calc(answered.filter(professional_id=row["professional__id"]))})
    return {**calc(answered), "by_professional": by_prof, "sent": SurveyResponse.objects.filter(clinic=clinic).count()}


@transaction.atomic
def book_online(clinic, *, name: str, phone: str, email: str, professional, service, starts_at) -> Appointment:
    """Agendamento feito pelo próprio paciente na página pública."""
    from apps.commercial.models import Lead, PipelineStage

    if not phone:
        raise DomainError("Informe o telefone")
    patient = find_or_create_by_phone(clinic, phone, name, source="Agendamento online")
    if email and not patient.email:
        patient.email = email
        patient.save(update_fields=["email"])
    appt = scheduling.create_appointment(clinic, patient=patient, professional=professional, service=service, starts_at=starts_at,
                                         booked_online=True, actor=scheduling.Actor())
    stage = PipelineStage.objects.filter(clinic=clinic, name__icontains="Avaliação").first() or PipelineStage.objects.filter(clinic=clinic).first()
    if stage and not Lead.objects.filter(clinic=clinic, patient=patient).exists():
        Lead.objects.create(clinic=clinic, stage=stage, patient=patient, name=patient.name, phone=patient.phone,
                            source="Agendamento online", interest=service.name if service else "", value_cents=appt.price_cents)
    return appt
