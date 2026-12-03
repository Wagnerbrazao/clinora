from rest_framework import serializers

from .models import FormResponse, FormTemplate, SurveyResponse

FIELD_TYPES = {"text", "textarea", "yesno", "select", "consent"}


class FormTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormTemplate
        fields = ["id", "name", "fields", "active", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_fields(self, fields):
        for f in fields:
            if not f.get("id") or not f.get("label") or f.get("type") not in FIELD_TYPES:
                raise serializers.ValidationError("Cada campo precisa de id, label e type válido")
        return fields


class FormResponseSerializer(serializers.ModelSerializer):
    template_name = serializers.CharField(source="template.name", read_only=True)
    patient_name = serializers.CharField(source="patient.name", read_only=True)

    class Meta:
        model = FormResponse
        fields = ["id", "template", "template_name", "patient", "patient_name", "appointment", "token", "answers", "submitted_at", "signed_name", "created_at"]
        read_only_fields = fields


class SurveySerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True)
    professional_name = serializers.CharField(source="professional.name", read_only=True, default=None)

    class Meta:
        model = SurveyResponse
        fields = ["id", "patient", "patient_name", "appointment", "professional_name", "score", "comment", "answered_at", "created_at"]
        read_only_fields = fields
