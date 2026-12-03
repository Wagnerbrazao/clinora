from rest_framework import serializers

from .models import CashSession, Charge, Invoice, PaymentMethod, Payout, Transaction


class TransactionSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True, default=None)
    professional_name = serializers.CharField(source="professional.name", read_only=True, default=None)
    invoice_number = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = [
            "id", "type", "status", "category", "description", "amount_cents", "method", "due_date", "paid_at",
            "patient", "patient_name", "professional", "professional_name", "appointment", "invoice_number", "created_at",
        ]
        read_only_fields = ["id", "paid_at", "created_at"]

    def get_invoice_number(self, t):
        inv = next((i for i in t.invoices.all() if i.status == "ISSUED"), None)
        return inv.number if inv else None


class ChargeSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Charge
        fields = [
            "id", "patient", "patient_name", "appointment", "amount_cents", "method", "status", "status_label",
            "description", "due_date", "paid_at", "installments", "gateway", "pix_code", "boleto_url", "payment_url",
            "reminders_sent", "created_at",
        ]
        read_only_fields = fields


class ChargeCreateSerializer(serializers.Serializer):
    patient = serializers.IntegerField()
    amount_cents = serializers.IntegerField(min_value=100)
    method = serializers.ChoiceField(choices=PaymentMethod.choices)
    description = serializers.CharField()
    due_date = serializers.DateField(required=False)
    appointment = serializers.IntegerField(required=False, allow_null=True)
    installments = serializers.IntegerField(required=False, min_value=1, max_value=12, default=1)


class CashSessionSerializer(serializers.ModelSerializer):
    opened_by_name = serializers.CharField(source="opened_by.name", read_only=True)

    class Meta:
        model = CashSession
        fields = ["id", "opened_by_name", "opening_cents", "closing_cents", "status", "created_at", "closed_at"]


class PayoutSerializer(serializers.ModelSerializer):
    professional_name = serializers.CharField(source="professional.name", read_only=True)

    class Meta:
        model = Payout
        fields = ["id", "professional", "professional_name", "period_start", "period_end", "gross_cents", "percent", "amount_cents", "status", "paid_at", "created_at"]
        read_only_fields = fields


class InvoiceSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True, default=None)

    class Meta:
        model = Invoice
        fields = ["id", "patient_name", "transaction", "amount_cents", "description", "status", "number", "provider", "issued_at", "error", "created_at"]
        read_only_fields = fields
