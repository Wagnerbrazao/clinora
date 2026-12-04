from datetime import date, datetime

from django.shortcuts import get_object_or_404
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import HasClinicPermission, require
from apps.core.views import TenantMixin, TenantViewSet
from apps.patients.models import Patient
from apps.scheduling.models import Appointment

from . import services
from .models import Charge, Invoice, PaymentMethod, Payout, Transaction
from .serializers import (
    CashSessionSerializer, ChargeCreateSerializer, ChargeSerializer, InvoiceSerializer, PayoutSerializer, TransactionSerializer,
)


class SummaryView(APIView):
    permission_classes = [HasClinicPermission]
    required_permissions = "finance:read"

    def get(self, request):
        month = request.query_params.get("month")
        ref = month or None
        return Response(services.monthly_summary(request.user.clinic, ref))


class TransactionViewSet(TenantViewSet):
    queryset = Transaction.objects.select_related("patient", "professional").prefetch_related("invoices")
    serializer_class = TransactionSerializer
    required_permissions = {"list": "finance:read", "retrieve": "finance:read", "create": "finance:write", "partial_update": "finance:write"}
    filterset_fields = {"type": ["exact"], "status": ["exact"], "due_date": ["gte", "lte"], "patient": ["exact"]}
    search_fields = ["description", "patient__name"]
    http_method_names = ["get", "post", "patch"]

    @action(detail=True, methods=["post"])
    @require("finance:write")
    def pay(self, request, pk=None):
        method = request.data.get("method", PaymentMethod.PIX)
        return Response(self.get_serializer(services.mark_paid(self.get_object(), method, request.user)).data)

    @action(detail=True, methods=["post"])
    @require("finance:write")
    def cancel(self, request, pk=None):
        tx = self.get_object()
        tx.status = Transaction.Status.CANCELED
        tx.save(update_fields=["status"])
        return Response(self.get_serializer(tx).data)

    @action(detail=True, methods=["post"])
    @require("invoices:write")
    def invoice(self, request, pk=None):
        return Response(InvoiceSerializer(services.issue_invoice(self.get_object(), request.user)).data)


class CashView(APIView):
    """Caixa: GET atual · POST {action: open|close|receive}."""

    permission_classes = [HasClinicPermission]
    required_permissions = "cash:operate"

    def get(self, request):
        cur = services.current_cash(request.user.clinic)
        if not cur:
            return Response(None)
        return Response({
            "session": CashSessionSerializer(cur["session"]).data,
            "transactions": TransactionSerializer(cur["transactions"], many=True).data,
            "by_method": cur["by_method"],
            "expected_cash": cur["expected_cash"],
        })

    def post(self, request):
        clinic, user, d = request.user.clinic, request.user, request.data
        act = d.get("action")
        if act == "open":
            return Response(CashSessionSerializer(services.open_cash(clinic, user, int(d.get("opening_cents", 0)), d.get("pin"))).data)
        if act == "close":
            return Response(services.close_cash(clinic, user, int(d.get("closing_cents", 0)), d.get("pin")))
        if act == "receive":
            appt = get_object_or_404(Appointment, pk=d.get("appointment"), clinic=clinic)
            amount = d.get("amount_cents")
            tx = services.receive_at_cash(clinic, user, appt, d.get("method", PaymentMethod.CASH), int(amount) if amount else None)
            return Response(TransactionSerializer(tx).data)
        return Response({"detail": "Ação inválida"}, status=400)


class ChargeViewSet(TenantMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Charge.objects.select_related("patient")
    serializer_class = ChargeSerializer
    required_permissions = {"list": "charges:read", "retrieve": "charges:read", "create": "charges:write"}
    filterset_fields = ["status", "patient", "method"]

    def create(self, request):
        s = ChargeCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        charge = services.create_charge(
            self.clinic, patient=get_object_or_404(Patient, pk=d["patient"], clinic=self.clinic),
            appointment=get_object_or_404(Appointment, pk=d["appointment"], clinic=self.clinic) if d.get("appointment") else None,
            amount_cents=d["amount_cents"], method=d["method"], description=d["description"], due_date=d.get("due_date"),
            installments=d["installments"], user=request.user,
        )
        return Response(ChargeSerializer(charge).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    @require("charges:write")
    def paid(self, request, pk=None):
        """Baixa manual / simulação. Com gateway real, a confirmação vem pelo webhook."""
        return Response(ChargeSerializer(services.charge_paid(self.get_object(), request.user)).data)

    @action(detail=True, methods=["post"])
    @require("charges:write")
    def cancel(self, request, pk=None):
        return Response(ChargeSerializer(services.cancel_charge(self.get_object(), request.user)).data)


class PayoutViewSet(TenantMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Payout.objects.select_related("professional")
    serializer_class = PayoutSerializer
    required_permissions = "payouts:manage"

    @action(detail=False)
    def preview(self, request):
        q = request.query_params
        try:
            date.fromisoformat(q["from"]), date.fromisoformat(q["to"])
        except (KeyError, ValueError):
            return Response({"detail": "Informe from/to em AAAA-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(services.payout_preview(self.clinic, date.fromisoformat(q["from"]), date.fromisoformat(q["to"])))

    def create(self, request):
        d = request.data
        try:
            prof, start, end = int(d["professional"]), date.fromisoformat(d["from"]), date.fromisoformat(d["to"])
        except (KeyError, TypeError, ValueError):
            return Response({"detail": "Informe profissional e período (from/to em AAAA-MM-DD)."}, status=status.HTTP_400_BAD_REQUEST)
        p = services.create_payout(self.clinic, request.user, prof, start, end)
        return Response(PayoutSerializer(p).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        return Response(PayoutSerializer(services.pay_payout(self.get_object(), request.user)).data)


class InvoiceViewSet(TenantMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Invoice.objects.select_related("patient")
    serializer_class = InvoiceSerializer
    required_permissions = "finance:read"
