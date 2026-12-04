from datetime import timedelta

from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import HasClinicPermission
from apps.core.utils import month_bounds
from apps.scheduling.models import Appointment

S = Appointment.Status


def attendance_rate(clinic, start, end) -> int | None:
    """Comparecimento = concluídas / (concluídas + faltas) no período."""
    agg = Appointment.objects.filter(clinic=clinic, starts_at__gte=start, starts_at__lt=end).aggregate(
        done=Count("id", filter=Q(status=S.COMPLETED)), missed=Count("id", filter=Q(status=S.NO_SHOW))
    )
    total = agg["done"] + agg["missed"]
    return round(agg["done"] * 100 / total) if total else None


class DashboardView(APIView):
    """Resumo da operação: consultas de hoje, sala de espera, comparecimento, receita prevista e sugestões da IA."""

    permission_classes = [HasClinicPermission]
    required_permissions = "dashboard:read"

    def get(self, request):
        from apps.ai.models import AiAction
        from apps.engagement.services import nps
        from apps.finance.models import Transaction
        from apps.scheduling.serializers import AppointmentSerializer

        clinic = request.user.clinic
        now = timezone.now()
        today = Appointment.objects.filter(clinic=clinic, starts_at__date=timezone.localdate()).select_related("patient", "professional", "service")
        m_start, m_end = month_bounds(now)
        p_start, _ = month_bounds(m_start - timedelta(days=1))
        this_rate, prev_rate = attendance_rate(clinic, m_start, m_end), attendance_rate(clinic, p_start, m_start)

        revenue = Transaction.objects.filter(clinic=clinic, type="INCOME", due_date__gte=m_start.date(), due_date__lt=m_end.date()).exclude(status="CANCELED")
        pending_confirmation = Appointment.objects.filter(clinic=clinic, starts_at__gte=now, status=S.SCHEDULED).count()
        by_prof = today.values("professional__name", "professional__specialty", "professional__color").annotate(
            total=Count("id"), done=Count("id", filter=Q(status=S.COMPLETED)), waiting=Count("id", filter=Q(status__in=[S.CHECKED_IN, S.CALLED]))
        )
        upcoming = [a for a in today if a.status in (S.SCHEDULED, S.CONFIRMED, S.CHECKED_IN, S.CALLED, S.IN_PROGRESS)]

        return Response({
            "today": {
                "appointments": today.exclude(status=S.CANCELED).count(),
                "in_progress": today.filter(status=S.IN_PROGRESS).count(),
                "waiting": today.filter(status=S.CHECKED_IN).count(),
                "called": today.filter(status=S.CALLED).count(),
                "completed": today.filter(status=S.COMPLETED).count(),
                "no_show": today.filter(status=S.NO_SHOW).count(),
            },
            "attendance": {"rate": this_rate, "previous": prev_rate, "delta": (this_rate - prev_rate) if this_rate is not None and prev_rate is not None else None},
            # Valores só para quem pode ver o financeiro.
            "revenue": {
                "forecast_cents": revenue.aggregate(s=Sum("amount_cents"))["s"] or 0,
                "received_cents": revenue.filter(status="PAID").aggregate(s=Sum("amount_cents"))["s"] or 0,
            } if "finance:read" in request.user.permissions else None,
            "awaiting_confirmation": pending_confirmation,
            "by_professional": list(by_prof),
            "agenda": AppointmentSerializer(upcoming[:12], many=True).data,
            "ai_pending": AiAction.objects.filter(clinic=clinic, status=AiAction.Status.PROPOSED).count(),
            "nps": nps(clinic),
        })
