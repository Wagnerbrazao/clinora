from django.contrib.postgres.fields import ArrayField
from django.db import models

from apps.core.models import TenantModel


class Patient(TenantModel):
    name = models.CharField(max_length=150)
    cpf = models.CharField(max_length=14, blank=True)
    birth_date = models.DateField(null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True, db_index=True)
    email = models.EmailField(blank=True)
    gender = models.CharField(max_length=20, blank=True)
    source = models.CharField("Origem", max_length=60, blank=True)  # Instagram, Indicação, Google...
    tags = ArrayField(models.CharField(max_length=40), default=list, blank=True)
    notes = models.TextField(blank=True)
    return_due_at = models.DateField("Retorno previsto", null=True, blank=True)
    referred_by = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="referrals")

    class Meta:
        ordering = ["name"]
        indexes = [models.Index(fields=["clinic", "name"])]

    def __str__(self):
        return self.name

    @property
    def first_name(self):
        return self.name.split(" ")[0]
