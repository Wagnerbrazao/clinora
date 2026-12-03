"""
Escriba clínico: transforma a transcrição da consulta em nota SOAP e redige documentos.
O resultado é sempre um rascunho — o profissional revisa e assina.
"""
import json
import re
from typing import Protocol

from .llm import ClaudeClient, claude

SOAP_SCHEMA = {
    "type": "object",
    "properties": {
        "subjective": {"type": "string", "description": "Queixa e história relatadas pelo paciente"},
        "objective": {"type": "string", "description": "Achados de exame físico e sinais vitais citados"},
        "assessment": {"type": "string", "description": "Hipóteses/avaliação mencionadas pelo profissional"},
        "plan": {"type": "string", "description": "Conduta, exames, prescrições e retorno combinados"},
    },
    "required": ["subjective", "objective", "assessment", "plan"],
    "additionalProperties": False,
}

SCRIBE_SYSTEM = """Você é um escriba clínico. Organize a transcrição de uma consulta em nota SOAP, em português, \
de forma objetiva e técnica. Use apenas o que foi dito na transcrição — não invente achados, diagnósticos ou doses. \
Se uma seção não tiver informação, escreva "Não relatado"."""

DOC_SYSTEM = """Você redige documentos clínicos (receita, atestado, pedido de exame, encaminhamento) em português, \
no formato usual brasileiro, a partir das instruções do profissional. Não acrescente medicamentos, doses ou CID que não \
foram informados. Deixe campos faltantes como [preencher]. Responda só com o texto do documento."""


class ClinicalScribe(Protocol):
    def structure(self, transcript: str, patient_name: str) -> dict: ...

    def draft_document(self, doc_type: str, instructions: str, patient_name: str, professional) -> str: ...


class ClaudeScribe:
    def __init__(self, client: ClaudeClient):
        self.client = client

    def structure(self, transcript: str, patient_name: str) -> dict:
        response, _ = self.client.create(
            system=SCRIBE_SYSTEM,
            messages=[{"role": "user", "content": f"Paciente: {patient_name}\n\nTranscrição:\n{transcript}"}],
            output_config={"effort": "medium", "format": {"type": "json_schema", "schema": SOAP_SCHEMA}},
        )
        if response.stop_reason == "refusal":
            return TemplateScribe().structure(transcript, patient_name)
        return {k: v for k, v in json.loads(ClaudeClient.text(response)).items() if k in SOAP_SCHEMA["properties"]}

    def draft_document(self, doc_type, instructions, patient_name, professional) -> str:
        response, _ = self.client.create(
            system=DOC_SYSTEM,
            messages=[{"role": "user", "content": (
                f"Tipo: {doc_type}\nPaciente: {patient_name}\nProfissional: {professional.name} {professional.council}\n"
                f"Instruções: {instructions}")}],
            output_config={"effort": "low"},
        )
        return ClaudeClient.text(response) or TemplateScribe().draft_document(doc_type, instructions, patient_name, professional)


class TemplateScribe:
    """Sem IA: separa a transcrição por palavras-chave e monta documentos por modelo."""

    KEYS = {
        "objective": r"(press[aã]o|temperatura|ausculta|exame f[ií]sico|peso|frequ[eê]ncia)",
        "assessment": r"(hip[oó]tese|diagn[oó]stico|parece ser|suspeita|avalia[cç][aã]o)",
        "plan": r"(prescrev|receit|solicit|exame|retorno|orient|tomar|usar)",
    }

    def structure(self, transcript: str, patient_name: str) -> dict:
        note = {"subjective": [], "objective": [], "assessment": [], "plan": []}
        for sentence in re.split(r"(?<=[.!?])\s+", transcript.strip()):
            section = next((k for k, rx in self.KEYS.items() if re.search(rx, sentence, re.I)), "subjective")
            note[section].append(sentence)
        return {k: " ".join(v) or "Não relatado" for k, v in note.items()}

    def draft_document(self, doc_type, instructions, patient_name, professional) -> str:
        return (f"{doc_type.upper()}\n\nPaciente: {patient_name}\n\n{instructions}\n\n"
                f"_______________________________\n{professional.name} — {professional.council or '[conselho]'}")


def get_scribe() -> ClinicalScribe:
    client = claude()
    return ClaudeScribe(client) if client.available else TemplateScribe()
