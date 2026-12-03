"""Comercial: funil de leads, campanhas e orçamentos."""
from datetime import timedelta

from django.db import transaction
from django.db.models import Max, Q
from django.utils import timezone

from apps.core.audit import audit
from apps.core.exceptions import DomainError
from apps.patients.models import Patient

from .models import Campaign, Lead, PatientPackage, PipelineStage, Quote


def move_lead(lead: Lead, stage: PipelineStage, position: int | None, user) -> Lead:
    if stage.clinic_id != lead.clinic_id:
        raise DomainError("Etapa inválida", 404)
    lead.stage = stage
    lead.position = position if position is not None else (stage.leads.aggregate(m=Max("position"))["m"] or 0) + 1
    lead.save(update_fields=["stage", "position", "updated_at"])
    audit(lead.clinic, "move", "Lead", lead.id, user=user, data={"stage": stage.name})
    return lead


@transaction.atomic
def convert_lead(lead: Lead, user) -> Patient:
    """Transforma o lead em paciente (reaproveita pelo telefone, se já existir)."""
    patient = lead.patient or Patient.objects.filter(clinic=lead.clinic, phone=lead.phone).exclude(phone="").first()
    if not patient:
        patient = Patient.objects.create(clinic=lead.clinic, name=lead.name, phone=lead.phone, email=lead.email, source=lead.source)
    lead.patient = patient
    won = lead.clinic and PipelineStage.objects.filter(clinic=lead.clinic, kind=PipelineStage.Kind.WON).first()
    if won:
        lead.stage = won
    lead.save()
    audit(lead.clinic, "convert", "Lead", lead.id, user=user, data={"patient": patient.id})
    return patient


def campaign_audience(campaign: Campaign):
    """Pacientes com telefone que atendem ao filtro (tags, origem, inatividade)."""
    a = campaign.audience or {}
    qs = Patient.objects.filter(clinic=campaign.clinic).exclude(phone="")
    if a.get("tags"):
        qs = qs.filter(tags__overlap=a["tags"])
    if a.get("source"):
        qs = qs.filter(source__iexact=a["source"])
    if a.get("inactive_days"):
        cutoff = timezone.now() - timedelta(days=int(a["inactive_days"]))
        qs = qs.exclude(appointments__starts_at__gte=cutoff)
    return qs.distinct()


def send_campaign(campaign: Campaign, user) -> Campaign:
    from apps.messaging.services import send_to_phone

    if campaign.status == Campaign.Status.SENT:
        raise DomainError("Campanha já enviada")
    sent = 0
    for p in campaign_audience(campaign):
        send_to_phone(campaign.clinic, p.phone, p.name, campaign.message.replace("{nome}", p.first_name), author="SYSTEM", patient=p)
        sent += 1
    campaign.status, campaign.sent_at, campaign.sent_count = Campaign.Status.SENT, timezone.now(), sent
    campaign.save()
    audit(campaign.clinic, "send", "Campaign", campaign.id, user=user, data={"sent": sent})
    return campaign


@transaction.atomic
def approve_quote(quote: Quote, user, *, create_package: bool = True) -> Quote:
    """Orçamento aprovado: vira pacote(s) de sessões para itens com quantidade > 1."""
    if quote.status == Quote.Status.APPROVED:
        return quote
    quote.status = Quote.Status.APPROVED
    quote.save(update_fields=["status"])
    if create_package:
        for item in quote.items.all():
            if item.quantity > 1:
                PatientPackage.objects.create(
                    clinic=quote.clinic, patient=quote.patient, service=item.service, name=f"{item.description} · {item.quantity} sessões",
                    total_sessions=item.quantity, price_cents=item.quantity * item.unit_cents,
                )
    audit(quote.clinic, "approve", "Quote", quote.id, user=user)
    return quote


def follow_ups_due(clinic):
    return Lead.objects.filter(clinic=clinic, next_follow_up_at__lte=timezone.now()).filter(Q(stage__kind=PipelineStage.Kind.OPEN))
