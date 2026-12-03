from rest_framework import serializers

from .models import ClinicalDocument, ClinicalPhoto, MedicalRecord


class MedicalRecordSerializer(serializers.ModelSerializer):
    professional_name = serializers.CharField(source="professional.name", read_only=True)
    patient_name = serializers.CharField(source="patient.name", read_only=True)

    class Meta:
        model = MedicalRecord
        fields = [
            "id", "patient", "patient_name", "professional", "professional_name", "appointment", "template",
            "subjective", "objective", "assessment", "plan", "transcript", "ai_generated", "signed_at",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "ai_generated", "signed_at", "created_at", "updated_at"]


class ClinicalDocumentSerializer(serializers.ModelSerializer):
    type_label = serializers.CharField(source="get_type_display", read_only=True)
    professional_name = serializers.CharField(source="professional.name", read_only=True)

    class Meta:
        model = ClinicalDocument
        fields = ["id", "patient", "professional", "professional_name", "type", "type_label", "content", "created_at"]
        read_only_fields = ["id", "created_at"]


class ClinicalPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicalPhoto
        fields = ["id", "patient", "image_url", "label", "taken_at", "notes", "created_at"]
        read_only_fields = ["id", "created_at"]


class TranscribeSerializer(serializers.Serializer):
    patient = serializers.IntegerField()
    professional = serializers.IntegerField()
    appointment = serializers.IntegerField(required=False, allow_null=True)
    transcript = serializers.CharField(min_length=10)


class DraftDocumentSerializer(serializers.Serializer):
    patient = serializers.IntegerField()
    professional = serializers.IntegerField()
    type = serializers.ChoiceField(choices=ClinicalDocument.Type.choices)
    instructions = serializers.CharField(min_length=3)
