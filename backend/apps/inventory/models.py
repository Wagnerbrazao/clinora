from django.db import models

from apps.core.models import TenantModel


class InventoryItem(TenantModel):
    name = models.CharField(max_length=120)
    sku = models.CharField(max_length=40, blank=True)
    unit = models.CharField(max_length=10, default="un")
    quantity = models.IntegerField(default=0)
    min_quantity = models.IntegerField(default=0)
    cost_cents = models.PositiveIntegerField(default=0)
    batch = models.CharField("Lote", max_length=40, blank=True)
    expires_at = models.DateField("Validade", null=True, blank=True)

    class Meta:
        ordering = ["name"]

    @property
    def low_stock(self):
        return self.quantity <= self.min_quantity


class StockMovement(models.Model):
    class Type(models.TextChoices):
        IN = "IN", "Entrada"
        OUT = "OUT", "Saída"
        ADJUST = "ADJUST", "Ajuste"

    item = models.ForeignKey(InventoryItem, on_delete=models.CASCADE, related_name="movements")
    type = models.CharField(max_length=10, choices=Type.choices)
    quantity = models.IntegerField()
    reason = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
