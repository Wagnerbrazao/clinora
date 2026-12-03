from datetime import timedelta

from django.utils import timezone

from apps.core.utils import only_digits

from .models import Patient


def find_or_create_by_phone(clinic, phone: str, name: str, source: str = "") -> Patient:
    digits = only_digits(phone)
    patient = Patient.objects.filter(clinic=clinic, phone=digits).first()
    return patient or Patient.objects.create(clinic=clinic, phone=digits, name=name, source=source)


def due_for_return(clinic, days: int = 30):
    today = timezone.localdate()
    return Patient.objects.filter(clinic=clinic, return_due_at__gte=today, return_due_at__lte=today + timedelta(days=days)).order_by("return_due_at")


def birthdays_today(clinic):
    today = timezone.localdate()
    return Patient.objects.filter(clinic=clinic, birth_date__month=today.month, birth_date__day=today.day)
