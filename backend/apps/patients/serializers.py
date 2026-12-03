from rest_framework import serializers

from apps.core.utils import only_digits

from .models import Patient


class PatientSerializer(serializers.ModelSerializer):
    referred_by_name = serializers.CharField(source="referred_by.name", read_only=True, default=None)
    referrals_count = serializers.IntegerField(source="referrals.count", read_only=True)

    class Meta:
        model = Patient
        fields = [
            "id", "name", "cpf", "birth_date", "phone", "email", "gender", "source", "tags", "notes",
            "return_due_at", "referred_by", "referred_by_name", "referrals_count", "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_phone(self, v):
        return only_digits(v)

    def validate_cpf(self, v):
        return only_digits(v)

    def validate_referred_by(self, v):
        if v and v.clinic_id != self.context["request"].user.clinic_id:
            raise serializers.ValidationError("Paciente inválido")
        return v
