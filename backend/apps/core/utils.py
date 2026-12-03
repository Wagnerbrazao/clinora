import secrets
from datetime import datetime, time, timedelta

from django.utils import timezone


def brl(cents: int) -> str:
    value = f"{cents / 100:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {value}"


def fmt_dt(dt: datetime) -> str:
    return timezone.localtime(dt).strftime("%d/%m/%Y às %H:%M")


def day_bounds(day) -> tuple[datetime, datetime]:
    tz = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), tz)
    return start, start + timedelta(days=1)


def month_bounds(ref: datetime) -> tuple[datetime, datetime]:
    if isinstance(ref, str):
        ref = datetime.fromisoformat(ref[:10] if len(ref) >= 10 else ref[:7] + "-01")
    if timezone.is_naive(ref):
        ref = timezone.make_aware(ref)
    ref = timezone.localtime(ref)
    start = ref.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    nxt = (start + timedelta(days=32)).replace(day=1)
    return start, nxt


def public_token() -> str:
    return secrets.token_hex(16)


def only_digits(value: str | None) -> str:
    return "".join(c for c in (value or "") if c.isdigit())
