from rest_framework import serializers

from .models import Appointment, Professional, Service, WaitlistEntry


class ProfessionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Professional
        fields = ["id", "name", "specialty", "council", "color", "payout_percent", "active", "user"]

    def to_representation(self, instance):
        """O percentual de repasse só aparece para quem gerencia a clínica ou os repasses."""
        data = super().to_representation(instance)
        request = self.context.get("request")
        perms = getattr(getattr(request, "user", None), "permissions", [])
        if "settings:manage" not in perms and "payouts:manage" not in perms:
            data.pop("payout_percent", None)
        return data


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ["id", "name", "duration_min", "price_cents", "return_in_days", "active"]


class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True)
    patient_phone = serializers.CharField(source="patient.phone", read_only=True)
    professional_name = serializers.CharField(source="professional.name", read_only=True)
    professional_color = serializers.CharField(source="professional.color", read_only=True)
    service_name = serializers.CharField(source="service.name", read_only=True, default=None)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Appointment
        fields = [
            "id", "patient", "patient_name", "patient_phone", "professional", "professional_name", "professional_color",
            "service", "service_name", "package", "starts_at", "ends_at", "status", "status_label", "type", "price_cents",
            "room", "notes", "telemed_url", "booked_online", "confirmed_at", "checked_in_at", "called_at", "started_at",
            "finished_at", "created_at",
        ]
        read_only_fields = fields


class AppointmentCreateSerializer(serializers.Serializer):
    patient = serializers.IntegerField()
    professional = serializers.IntegerField()
    service = serializers.IntegerField(required=False, allow_null=True)
    package = serializers.IntegerField(required=False, allow_null=True)
    starts_at = serializers.DateTimeField()
    duration_min = serializers.IntegerField(required=False, min_value=5)
    type = serializers.ChoiceField(choices=Appointment.Type.choices, default=Appointment.Type.IN_PERSON)
    price_cents = serializers.IntegerField(required=False, min_value=0)
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    room = serializers.CharField(required=False, allow_blank=True, default="")


class RescheduleSerializer(serializers.Serializer):
    starts_at = serializers.DateTimeField()
    professional = serializers.IntegerField(required=False)


class StatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Appointment.Status.choices)
    room = serializers.CharField(required=False, allow_blank=True)


class WaitlistSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source="patient.name", read_only=True)
    patient_phone = serializers.CharField(source="patient.phone", read_only=True)
    professional_name = serializers.CharField(source="professional.name", read_only=True, default=None)
    service_name = serializers.CharField(source="service.name", read_only=True, default=None)

    class Meta:
        model = WaitlistEntry
        fields = ["id", "patient", "patient_name", "patient_phone", "professional", "professional_name", "service", "service_name", "preferred_period", "notes", "status", "created_at"]
        read_only_fields = ["id", "created_at"]
        read_only_fields = ["id", "status", "created_at"]
