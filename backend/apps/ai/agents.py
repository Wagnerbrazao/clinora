"""
Atendente de WhatsApp. Duas implementações da mesma interface (Liskov):
- ClaudeWhatsAppAgent: usa a API do Claude com ferramentas (consulta horários e propõe ações).
- RuleBasedWhatsAppAgent: regras simples, para quando não há chave de API.
Toda resposta e ação vira proposta na fila de aprovação — nada sai sem a clínica permitir.
"""
import json
import logging
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Protocol

from django.utils import timezone

from apps.core.utils import brl, fmt_dt
from apps.messaging.models import Conversation, Message
from apps.scheduling import services as sched
from apps.scheduling.models import Appointment, Professional, Service

from . import actions
from .actions import Proposal
from .llm import ClaudeClient, Usage, claude

log = logging.getLogger("clinora")


@dataclass
class AgentContext:
    clinic: object
    conversation: Conversation
    professionals: list
    services: list
    knowledge: list
    upcoming: list
    history: list[tuple[str, str]]


@dataclass
class AgentOutcome:
    reply: str = ""
    proposals: list[Proposal] = field(default_factory=list)
    handoff: bool = False
    reasoning: str = ""
    usage: Usage = field(default_factory=Usage)


class WhatsAppAgent(Protocol):
    def respond(self, ctx: AgentContext) -> AgentOutcome: ...


WEEKDAYS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]


def _weekdays(days) -> str:
    days = sorted(days or range(7))
    return "todos os dias" if len(days) == 7 else ", ".join(WEEKDAYS[d] for d in days)


def build_context(conv: Conversation) -> AgentContext:
    clinic = conv.clinic
    upcoming = []
    if conv.patient_id:
        upcoming = list(Appointment.objects.filter(patient_id=conv.patient_id, starts_at__gte=timezone.now(),
                                                   status__in=[Appointment.Status.SCHEDULED, Appointment.Status.CONFIRMED])
                        .select_related("professional", "service").order_by("starts_at")[:5])
    history = [("paciente" if m.direction == Message.Direction.INBOUND else "clinica", m.body)
               for m in reversed(list(conv.messages.order_by("-created_at")[:20]))]
    return AgentContext(
        clinic=clinic, conversation=conv,
        professionals=list(Professional.objects.filter(clinic=clinic, active=True)),
        services=list(Service.objects.filter(clinic=clinic, active=True)),
        knowledge=_knowledge(clinic),
        upcoming=upcoming, history=history,
    )


def _knowledge(clinic):
    from apps.messaging.models import KnowledgeEntry

    return list(KnowledgeEntry.objects.filter(clinic=clinic))


def describe(ctx: AgentContext) -> str:
    c, conv = ctx.clinic, ctx.conversation
    now = timezone.localtime()
    weekdays = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
    lines = [
        f"Clínica: {c.name}" + (f" — {c.address}" if c.address else ""),
        f"Expediente: {c.opening_hour}h às {c.closing_hour}h, {_weekdays(c.working_days)}.",
        f"Agora: {now:%d/%m/%Y %H:%M} ({weekdays[now.weekday()]}), fuso America/Sao_Paulo.",
        "", "Profissionais:", *[f"- id={p.id} {p.name} ({p.specialty})" for p in ctx.professionals],
        "", "Serviços:", *[f"- id={s.id} {s.name}: {brl(s.price_cents)}, {s.duration_min} min" for s in ctx.services],
        "", "Base de conhecimento:", *([f"### {k.title}\n{k.content}" for k in ctx.knowledge] or ["(vazia)"]),
        "", f"Contato: {conv.contact_name} (tel {conv.phone}) — " + (f"paciente cadastrado id={conv.patient_id}" if conv.patient_id else "ainda não é paciente"),
        "Próximas consultas do contato:",
        *([f"- appointment_id={a.id} {fmt_dt(a.starts_at)} com {a.professional.name}"
           + (f" ({a.service.name})" if a.service else "") + (" — confirmada" if a.status == "CONFIRMED" else " — não confirmada")
           for a in ctx.upcoming] or ["(nenhuma)"]),
        "", "Conversa (mais antiga primeiro):", *[f"[{who}] {body}" for who, body in ctx.history],
    ]
    return "\n".join(lines)


# ── Claude ────────────────────────────────────────────────

SYSTEM_PROMPT = """Você é a atendente virtual de uma clínica de saúde no WhatsApp. Escreva em português do Brasil, \
com tom acolhedor e frases curtas, como uma recepcionista experiente. Sem emojis em excesso.

O que você pode fazer:
- Tirar dúvidas usando SOMENTE a base de conhecimento, os serviços e os profissionais informados. Se não souber, diga que vai \
verificar com a equipe e use `encaminhar_para_equipe`.
- Agendar: use `buscar_horarios` para ver horários livres reais e ofereça 2 ou 3 opções. Quando o contato escolher um horário, \
use `propor_agendamento`. Nunca invente horários.
- Confirmar, desmarcar ou remarcar consultas existentes com as ferramentas `propor_*`.

Regras:
- Você não dá diagnóstico, não interpreta exames e não indica remédios. Em sintomas graves (dor no peito, falta de ar, \
sangramento intenso, ideias suicidas), oriente procurar emergência/SAMU 192 imediatamente e encaminhe para a equipe.
- As ferramentas `propor_*` não executam na hora: a equipe aprova. Diga ao contato que está "reservando" ou "confirmando com a equipe".
- Sua resposta final (texto) é a mensagem que será enviada ao contato. Seja breve: no máximo 4 linhas."""

TOOLS = [
    {
        "name": "buscar_horarios",
        "description": "Lista horários livres de um profissional numa data. Use antes de oferecer horários.",
        "input_schema": {"type": "object", "properties": {
            "professional_id": {"type": "integer"}, "data": {"type": "string", "description": "YYYY-MM-DD"},
            "service_id": {"type": "integer", "description": "Opcional, para usar a duração do serviço"}},
            "required": ["professional_id", "data"]},
    },
    {
        "name": "propor_agendamento",
        "description": "Propõe marcar uma consulta num horário que o contato escolheu (vai para aprovação da equipe).",
        "input_schema": {"type": "object", "properties": {
            "professional_id": {"type": "integer"}, "service_id": {"type": "integer"},
            "starts_at": {"type": "string", "description": "ISO 8601 com fuso, ex.: 2026-12-04T16:00:00-03:00"},
            "nome_paciente": {"type": "string"}, "motivo": {"type": "string", "description": "Por que está propondo"}},
            "required": ["professional_id", "starts_at", "nome_paciente", "motivo"]},
    },
    {
        "name": "propor_confirmacao",
        "description": "O contato confirmou presença numa consulta existente.",
        "input_schema": {"type": "object", "properties": {"appointment_id": {"type": "integer"}}, "required": ["appointment_id"]},
    },
    {
        "name": "propor_cancelamento",
        "description": "O contato pediu para desmarcar uma consulta existente.",
        "input_schema": {"type": "object", "properties": {"appointment_id": {"type": "integer"}, "motivo": {"type": "string"}},
                         "required": ["appointment_id", "motivo"]},
    },
    {
        "name": "propor_remarcacao",
        "description": "Mudar uma consulta existente para outro horário livre.",
        "input_schema": {"type": "object", "properties": {"appointment_id": {"type": "integer"}, "starts_at": {"type": "string"}},
                         "required": ["appointment_id", "starts_at"]},
    },
    {
        "name": "encaminhar_para_equipe",
        "description": "Passa a conversa para um humano (dúvida fora da base, reclamação, urgência, pedido clínico).",
        "input_schema": {"type": "object", "properties": {"motivo": {"type": "string"}}, "required": ["motivo"]},
    },
]


class ClaudeWhatsAppAgent:
    MAX_TURNS = 6

    def __init__(self, client: ClaudeClient):
        self.client = client

    def respond(self, ctx: AgentContext) -> AgentOutcome:
        out = AgentOutcome()
        conv = ctx.conversation
        messages = [{"role": "user", "content": describe(ctx) + "\n\nResponda à última mensagem do contato."}]
        for _ in range(self.MAX_TURNS):
            response, usage = self.client.create(
                system=SYSTEM_PROMPT, tools=TOOLS, messages=messages,
                output_config={"effort": "low"}, cache_control={"type": "ephemeral"},
            )
            out.usage = out.usage + usage if out.usage.model != "regras" else usage
            if response.stop_reason == "refusal":
                out.handoff = True
                return out
            if response.stop_reason != "tool_use":
                out.reply = ClaudeClient.text(response)
                return out
            messages.append({"role": "assistant", "content": response.content})
            results = []
            for block in response.content:
                if block.type != "tool_use":
                    continue
                try:
                    content = self._run_tool(ctx, block.name, block.input, out)
                    results.append({"type": "tool_result", "tool_use_id": block.id, "content": content})
                except Exception as e:  # noqa: BLE001 — devolve o erro para o modelo corrigir
                    results.append({"type": "tool_result", "tool_use_id": block.id, "content": f"Erro: {e}", "is_error": True})
            messages.append({"role": "user", "content": results})
        out.handoff = True
        return out

    def _run_tool(self, ctx: AgentContext, name: str, args: dict, out: AgentOutcome) -> str:
        conv = ctx.conversation
        if name == "buscar_horarios":
            prof = Professional.objects.get(id=args["professional_id"], clinic=ctx.clinic)
            svc = Service.objects.filter(id=args.get("service_id"), clinic=ctx.clinic).first()
            slots = sched.available_slots(ctx.clinic, prof, date.fromisoformat(args["data"]), svc.duration_min if svc else 30)
            return json.dumps([s.isoformat() for s in slots[:12]]) if slots else "Nenhum horário livre nessa data."
        if name == "propor_agendamento":
            prof = Professional.objects.get(id=args["professional_id"], clinic=ctx.clinic)
            starts = datetime.fromisoformat(args["starts_at"])
            out.proposals.append(Proposal(
                kind="SCHEDULE_APPOINTMENT", title=f"Agendar {args['nome_paciente']} {fmt_dt(starts)}",
                summary=f"{prof.name} · pedido pelo WhatsApp", reasoning=args.get("motivo", ""),
                payload={"patient_id": conv.patient_id, "patient_name": args["nome_paciente"], "phone": conv.phone,
                         "professional_id": prof.id, "service_id": args.get("service_id"), "starts_at": starts.isoformat()},
            ))
            return "Proposta registrada; a equipe vai aprovar."
        if name in ("propor_confirmacao", "propor_cancelamento", "propor_remarcacao"):
            appt = Appointment.objects.select_related("patient").get(id=args["appointment_id"], clinic=ctx.clinic, patient_id=conv.patient_id)
            if name == "propor_confirmacao":
                out.proposals.append(Proposal("CONFIRM_APPOINTMENT", f"Confirmar {appt.patient.name} {fmt_dt(appt.starts_at)}",
                                              {"appointment_id": appt.id}, reasoning="O paciente confirmou pelo WhatsApp."))
            elif name == "propor_cancelamento":
                out.proposals.append(Proposal("CANCEL_APPOINTMENT", f"Desmarcar {appt.patient.name} {fmt_dt(appt.starts_at)}",
                                              {"appointment_id": appt.id}, reasoning=args.get("motivo", "")))
            else:
                starts = datetime.fromisoformat(args["starts_at"])
                out.proposals.append(Proposal("RESCHEDULE_APPOINTMENT", f"Remarcar {appt.patient.name} para {fmt_dt(starts)}",
                                              {"appointment_id": appt.id, "starts_at": starts.isoformat()}, reasoning="Pedido do paciente."))
            return "Proposta registrada; a equipe vai aprovar."
        if name == "encaminhar_para_equipe":
            out.handoff = True
            out.reasoning = args.get("motivo", "")
            return "Conversa encaminhada para a equipe."
        raise ValueError(f"Ferramenta desconhecida: {name}")


# ── Regras (sem chave de API) ─────────────────────────────


def _norm(text: str) -> str:
    return unicodedata.normalize("NFD", text.lower()).encode("ascii", "ignore").decode()


class RuleBasedWhatsAppAgent:
    """Fallback offline: entende pedidos comuns por palavras-chave."""

    def respond(self, ctx: AgentContext) -> AgentOutcome:
        last = _norm(ctx.history[-1][1]) if ctx.history else ""
        conv, out = ctx.conversation, AgentOutcome()
        first = conv.contact_name.split(" ")[0]
        nxt = ctx.upcoming[0] if ctx.upcoming else None

        if re.search(r"\b(dor no peito|falta de ar|desmai|sangra|suicid|emergencia)", last):
            out.reply = "Isso pode ser uma emergência. Procure o pronto-socorro mais próximo ou ligue 192 (SAMU) agora. Já avisei nossa equipe."
            out.handoff = True
        elif nxt and re.search(r"\b(confirm|sim|ok|combinado|estarei|vou sim)", last):
            out.proposals.append(Proposal("CONFIRM_APPOINTMENT", f"Confirmar {first} {fmt_dt(nxt.starts_at)}", {"appointment_id": nxt.id},
                                          reasoning="O paciente respondeu confirmando."))
            out.reply = f"Perfeito, {first}! Sua consulta de {fmt_dt(nxt.starts_at)} está confirmada. Até lá!"
        elif nxt and re.search(r"\b(desmarc|cancel|nao vou|nao poderei)", last):
            out.proposals.append(Proposal("CANCEL_APPOINTMENT", f"Desmarcar {first} {fmt_dt(nxt.starts_at)}", {"appointment_id": nxt.id},
                                          reasoning="O paciente pediu para desmarcar."))
            out.reply = f"Tudo bem, {first}. Vou desmarcar sua consulta de {fmt_dt(nxt.starts_at)}. Quer que eu veja outro horário?"
        elif re.search(r"\b(agend|marcar|consulta|horario|vaga|disponib)", last) and ctx.professionals:
            prof = ctx.professionals[0]
            slots = sched.next_available(ctx.clinic, prof, limit=3)
            if slots:
                opts = "\n".join(f"• {fmt_dt(s)}" for s in slots)
                out.reply = f"Olá, {first}! Tenho estes horários com {prof.name}:\n{opts}\nQual fica melhor para você?"
            else:
                out.reply = "No momento não encontrei horários livres. Vou pedir para a equipe te retornar."
                out.handoff = True
        elif re.search(r"\b(preco|valor|quanto|custa)", last) and ctx.services:
            prices = "\n".join(f"• {s.name}: {brl(s.price_cents)}" for s in ctx.services[:6])
            out.reply = f"Nossos valores:\n{prices}\nPosso agendar para você?"
        else:
            hit = next((k for k in ctx.knowledge if any(w in last for w in _norm(k.title).split() if len(w) > 3)), None)
            if hit:
                out.reply = hit.content[:600]
            else:
                out.reply = f"Olá, {first}! Sou a assistente da {ctx.clinic.name}. Posso ajudar a agendar, confirmar ou tirar dúvidas. Como posso ajudar?"
        return out


def get_whatsapp_agent() -> WhatsAppAgent:
    client = claude()
    return ClaudeWhatsAppAgent(client) if client.available else RuleBasedWhatsAppAgent()


def handle_inbound(conv: Conversation) -> None:
    """Chamado a cada mensagem recebida: a IA redige a resposta e propõe ações para aprovação."""
    if not conv.ai_enabled or conv.status == Conversation.Status.PENDING:
        return
    try:
        outcome = get_whatsapp_agent().respond(build_context(conv))
    except Exception:  # noqa: BLE001 — falha da IA nunca derruba o recebimento
        log.exception("Falha no atendente de IA")
        return
    for p in outcome.proposals:
        actions.propose(conv.clinic, p, "WHATSAPP")
    if outcome.reply:
        actions.propose(conv.clinic, Proposal(
            kind="REPLY_WHATSAPP", title=f"Responder {conv.contact_name}", summary=outcome.reply,
            reasoning=outcome.reasoning or "Resposta à última mensagem, baseada na base de conhecimento e na agenda.",
            payload={"conversation_id": conv.id, "body": outcome.reply},
        ), "WHATSAPP", outcome.usage)
    if outcome.handoff:
        conv.status = Conversation.Status.PENDING
        conv.save(update_fields=["status"])
