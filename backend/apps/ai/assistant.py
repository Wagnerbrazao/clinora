"""
Assistente da equipe: pedidos em português "em qualquer tela" viram propostas na fila de aprovação.
Ex.: "cobre a Marina pela avaliação de ontem", "encaixe o João amanhã às 16h com a Dra. Ana".
"""
import json
from datetime import date, datetime

from django.utils import timezone

from apps.core.utils import brl, fmt_dt
from apps.patients.models import Patient
from apps.scheduling import services as sched
from apps.scheduling.models import Appointment, Professional, Service

from . import actions
from .actions import Proposal
from .llm import ClaudeClient, claude

SYSTEM = """Você é o assistente interno de uma clínica. A equipe pede coisas em português e você executa usando as ferramentas. \
Ações que mudam algo (agendar, cobrar, enviar mensagem) viram PROPOSTAS para a equipe aprovar. \
Primeiro encontre o paciente com `buscar_paciente`; se houver ambiguidade, pergunte. Valores em centavos. \
No fim, responda em 1–3 frases dizendo o que foi proposto."""

TOOLS = [
    {"name": "buscar_paciente", "description": "Busca pacientes por nome ou telefone.",
     "input_schema": {"type": "object", "properties": {"termo": {"type": "string"}}, "required": ["termo"]}},
    {"name": "consultas_do_paciente", "description": "Últimas e próximas consultas de um paciente.",
     "input_schema": {"type": "object", "properties": {"patient_id": {"type": "integer"}}, "required": ["patient_id"]}},
    {"name": "buscar_horarios", "description": "Horários livres de um profissional numa data (YYYY-MM-DD).",
     "input_schema": {"type": "object", "properties": {"professional_id": {"type": "integer"}, "data": {"type": "string"}}, "required": ["professional_id", "data"]}},
    {"name": "propor_agendamento", "description": "Propõe agendar.",
     "input_schema": {"type": "object", "properties": {"patient_id": {"type": "integer"}, "professional_id": {"type": "integer"},
                                                       "service_id": {"type": "integer"}, "starts_at": {"type": "string"}},
                      "required": ["patient_id", "professional_id", "starts_at"]}},
    {"name": "propor_cobranca", "description": "Propõe gerar cobrança Pix/boleto/link e enviar ao paciente.",
     "input_schema": {"type": "object", "properties": {"patient_id": {"type": "integer"}, "amount_cents": {"type": "integer"},
                                                       "method": {"type": "string", "enum": ["PIX", "BOLETO", "LINK"]}, "description": {"type": "string"}},
                      "required": ["patient_id", "amount_cents", "description"]}},
    {"name": "propor_mensagem", "description": "Propõe enviar uma mensagem de WhatsApp ao paciente.",
     "input_schema": {"type": "object", "properties": {"patient_id": {"type": "integer"}, "texto": {"type": "string"}}, "required": ["patient_id", "texto"]}},
]


def _context(clinic) -> str:
    now = timezone.localtime()
    return "\n".join([
        f"Agora: {now:%d/%m/%Y %H:%M}.",
        "Profissionais: " + "; ".join(f"id={p.id} {p.name} ({p.specialty})" for p in Professional.objects.filter(clinic=clinic, active=True)),
        "Serviços: " + "; ".join(f"id={s.id} {s.name} {brl(s.price_cents)}" for s in Service.objects.filter(clinic=clinic, active=True)),
    ])


class Assistant:
    def __init__(self, clinic, user):
        self.clinic, self.user, self.created = clinic, user, []

    def run(self, command: str) -> dict:
        client = claude()
        if not client.available:
            return {"reply": "O assistente precisa da chave da API do Claude (ANTHROPIC_API_KEY) no servidor.", "actions": []}
        messages = [{"role": "user", "content": f"{_context(self.clinic)}\n\nPedido de {self.user.name}: {command}"}]
        total = None
        for _ in range(8):
            response, usage = client.create(system=SYSTEM, tools=TOOLS, messages=messages, output_config={"effort": "low"})
            total = usage if total is None else total + usage
            if response.stop_reason != "tool_use":
                return {"reply": ClaudeClient.text(response), "actions": self.created, "usage": total}
            messages.append({"role": "assistant", "content": response.content})
            results = []
            for b in (b for b in response.content if b.type == "tool_use"):
                try:
                    results.append({"type": "tool_result", "tool_use_id": b.id, "content": self._tool(b.name, b.input)})
                except Exception as e:  # noqa: BLE001
                    results.append({"type": "tool_result", "tool_use_id": b.id, "content": f"Erro: {e}", "is_error": True})
            messages.append({"role": "user", "content": results})
        return {"reply": "Não consegui concluir o pedido. Tente detalhar mais.", "actions": self.created, "usage": total}

    def _patient(self, pid) -> Patient:
        return Patient.objects.get(id=pid, clinic=self.clinic)

    def _propose(self, p: Proposal) -> str:
        a = actions.propose(self.clinic, p, "ASSISTANT")
        if a:
            self.created.append(a)
        return "Proposta criada e aguardando aprovação." if a else "Ação desligada nas configurações de autonomia."

    def _tool(self, name: str, args: dict) -> str:
        if name == "buscar_paciente":
            from django.db.models import Q

            t = args["termo"]
            found = Patient.objects.filter(clinic=self.clinic).filter(Q(name__icontains=t) | Q(phone__icontains=t))[:8]
            return json.dumps([{"id": p.id, "nome": p.name, "telefone": p.phone} for p in found], ensure_ascii=False) or "[]"
        if name == "consultas_do_paciente":
            appts = Appointment.objects.filter(patient=self._patient(args["patient_id"])).select_related("professional", "service").order_by("-starts_at")[:8]
            return json.dumps([{"id": a.id, "quando": fmt_dt(a.starts_at), "profissional": a.professional.name,
                                "servico": a.service.name if a.service else None, "status": a.get_status_display(),
                                "valor_cents": a.price_cents} for a in appts], ensure_ascii=False)
        if name == "buscar_horarios":
            prof = Professional.objects.get(id=args["professional_id"], clinic=self.clinic)
            return json.dumps([s.isoformat() for s in sched.available_slots(self.clinic, prof, date.fromisoformat(args["data"]))[:12]])
        if name == "propor_agendamento":
            p = self._patient(args["patient_id"])
            starts = datetime.fromisoformat(args["starts_at"])
            return self._propose(Proposal("SCHEDULE_APPOINTMENT", f"Agendar {p.name} {fmt_dt(starts)}",
                                          {"patient_id": p.id, "professional_id": args["professional_id"], "service_id": args.get("service_id"),
                                           "starts_at": starts.isoformat()}, reasoning=f"Pedido de {self.user.name}."))
        if name == "propor_cobranca":
            p = self._patient(args["patient_id"])
            return self._propose(Proposal("CREATE_CHARGE", f"Cobrar {p.name} {brl(args['amount_cents'])}",
                                          {"patient_id": p.id, "amount_cents": args["amount_cents"], "method": args.get("method", "PIX"),
                                           "description": args["description"]}, reasoning=f"Pedido de {self.user.name}."))
        if name == "propor_mensagem":
            p = self._patient(args["patient_id"])
            return self._propose(Proposal("SEND_MESSAGE", f"Mensagem para {p.name}", {"patient_id": p.id, "phone": p.phone, "name": p.name, "body": args["texto"]},
                                          summary=args["texto"], reasoning=f"Pedido de {self.user.name}."))
        raise ValueError(f"Ferramenta desconhecida: {name}")


def explain_finance(clinic, summary: dict) -> str:
    """'Números do mês explicados por IA' — com fallback em texto montado por regras."""
    client = claude()

    def ranked(d: dict, n=3) -> str:
        items = sorted(d.items(), key=lambda kv: kv[1], reverse=True)[:n]
        return ", ".join(f"{k} ({brl(v)})" for k, v in items) or "nenhum lançamento"

    facts = (f"Saldo {brl(summary['balance'])}; entradas recebidas {brl(summary['income_paid'])} de {brl(summary['income_forecast'])} previstas "
             f"({summary['income_progress']}%); saídas pagas {brl(summary['expense_paid'])} ({summary['expense_ratio']}% das entradas); "
             f"vencidos {brl(summary['overdue'])}; maiores saídas: {ranked(summary['by_category'])}; "
             f"receita por profissional: {ranked(summary['by_professional'])}.")
    if not client.available:
        lines = [
            f"Neste mês entraram {brl(summary['income_paid'])} de {brl(summary['income_forecast'])} previstos ({summary['income_progress']}%).",
            f"Saídas pagas até agora: {brl(summary['expense_paid'])} ({summary['expense_ratio']}% das entradas).",
        ]
        if summary["by_professional"]:
            lines.append(f"Quem mais faturou: {ranked(summary['by_professional'], 2)}.")
        if summary["by_category"]:
            lines.append(f"Maiores despesas do mês: {ranked(summary['by_category'])}.")
        if summary["overdue"]:
            lines.append(f"Atenção: {brl(summary['overdue'])} estão vencidos — a automação de cobrança pode lembrar esses pacientes.")
        if summary["expense_ratio"] > 70:
            lines.append("As saídas já passam de 70% das entradas; vale revisar as despesas fixas.")
        return " ".join(lines)
    response, _ = client.create(
        system="Você é um consultor financeiro de clínicas. Explique os números do mês em português simples, em até 5 frases, "
               "com 1 ou 2 sugestões práticas. Não invente números.",
        messages=[{"role": "user", "content": facts}],
        output_config={"effort": "low"},
    )
    return ClaudeClient.text(response)
