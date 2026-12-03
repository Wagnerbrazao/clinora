from django.db import transaction
from rest_framework import serializers

from .models import Campaign, Lead, PatientPackage, PipelineStage, Quote, QuoteItem


class StageSerializer(serializers.ModelSerializer):
    leads_count = serializers.IntegerField(read_only=True, default=0)
    total_cents = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = PipelineStage
        fields = ["id", "name", "order", "color", "kind", "leads_count", "total_cents"]


class LeadSerializer(serializers.ModelSerializer):
    stage_name = serializers.CharField(source="stage.name", read_only=True)

    class Meta:
        model = Lead
        fields = [
            "id", "stage", "stage_name", "patient", "name", "phone", "email", "source", "interest", "value_cents",
            "notes", "next_follow_up_at", "lost_reason", "position", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "patient", "created_at", "updated_at"]

    def validate_stage(self, stage):
        if stage.clinic_id != self.context["request"].user.clinic_id:
            raise serializers.ValidationError("Etapa inválida")
        return stage


class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = ["id", "name", "message", "audience", "status", "sent_at", "sent_count", "created_at"]
        read_only_fields = ["id", "status", "sent_at", "sent_count", "created_at"]


class QuoteItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuoteItem
        fields = ["id", "service", "description", "quantity", "unit_cents"]


class QuoteSerializer(serializers.ModelSerializer):
    items = QuoteItemSerializer(many=True)
    patient_name = serializers.CharField(source="patient.name", read_only=True)
    subtotal_cents = serializers.IntegerField(read_only=True)
    total_cents = serializers.IntegerField(read_only=True)

    class Meta:
        model = Quote
        fields = ["id", "patient", "patient_name", "status", "items", "discount_cents", "subtotal_cents", "total_cents", "valid_until", "notes", "created_at"]
        read_only_fields = ["id", "status", "created_at"]

    @transaction.atomic
    def create(self, validated):
        items = validated.pop("items")
        quote = Quote.objects.create(**validated)
        QuoteItem.objects.bulk_create(QuoteItem(quote=quote, **i) for i in items)
        return quote

    @transaction.atomic
    def update(self, quote, validated):
        items = validated.pop("items", None)
        for k, v in validated.items():
            setattr(quote, k, v)
        quote.save()
        if items is not None:
            quote.items.all().delete()
            QuoteItem.objects.bulk_create(QuoteItem(quote=quote, **i) for i in items)
        return quote


class PatientPackageSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True)
    remaining = serializers.IntegerField(read_only=True)

    class Meta:
        model = PatientPackage
        fields = ["id", "patient", "patient_name", "service", "name", "total_sessions", "used_sessions", "remaining", "price_cents", "expires_at", "created_at"]
        read_only_fields = ["id", "used_sessions", "created_at"]
