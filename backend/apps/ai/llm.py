"""Único ponto de contato com a API do Claude. Sem ANTHROPIC_API_KEY, os fallbacks por regras assumem."""
import logging
import time
from dataclasses import dataclass

from django.conf import settings

log = logging.getLogger("clinora")

# US$ por 1M tokens == micro-dólares por token
PRICING = {
    "claude-opus-5-5": (4.0, 20.0),
    "claude-sonnet-5-5": (2.0, 10.0),
    "claude-haiku-5-5": (0.1, 0.5),
}


@dataclass
class Usage:
    model: str = "regras"
    input_tokens: int = 0
    output_tokens: int = 0
    cost_micro_usd: int = 0
    duration_ms: int = 0

    def __add__(self, other: "Usage") -> "Usage":
        return Usage(other.model, self.input_tokens + other.input_tokens, self.output_tokens + other.output_tokens,
                     self.cost_micro_usd + other.cost_micro_usd, self.duration_ms + other.duration_ms)


class ClaudeClient:
    def __init__(self):
        self.model = settings.ANTHROPIC_MODEL or "claude-opus-5-5"
        self._client = None
        if settings.ANTHROPIC_API_KEY:
            import anthropic

            self._client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

    @property
    def available(self) -> bool:
        return self._client is not None

    def create(self, **params):
        """Chamada à Messages API com fallback automático do servidor em caso de recusa por política."""
        if not self._client:
            raise RuntimeError("ANTHROPIC_API_KEY não configurada")
        started = time.monotonic()
        response = self._client.beta.messages.create(
            model=self.model,
            max_tokens=params.pop("max_tokens", 16000),
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            **params,
        )
        u = response.usage
        inp = u.input_tokens + (u.cache_read_input_tokens or 0) + (u.cache_creation_input_tokens or 0)
        price_in, price_out = PRICING.get(response.model, PRICING.get(self.model, PRICING["claude-opus-5-5"]))
        usage = Usage(response.model, inp, u.output_tokens, round(inp * price_in + u.output_tokens * price_out),
                      int((time.monotonic() - started) * 1000))
        if response.stop_reason == "refusal":
            log.warning("Claude recusou a solicitação")
        return response, usage

    @staticmethod
    def text(response) -> str:
        return "\n".join(b.text for b in response.content if b.type == "text").strip()


_client: ClaudeClient | None = None


def claude() -> ClaudeClient:
    global _client
    if _client is None:
        _client = ClaudeClient()
    return _client
