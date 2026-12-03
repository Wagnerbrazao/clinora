from django.db import transaction
from django.db.models import F
from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.core.audit import audit
from apps.core.exceptions import DomainError
from apps.core.permissions import require
from apps.core.views import TenantViewSet, crud_permissions

from .models import InventoryItem, StockMovement


class StockMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockMovement
        fields = ["id", "type", "quantity", "reason", "created_at"]


class InventoryItemSerializer(serializers.ModelSerializer):
    low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = InventoryItem
        fields = ["id", "name", "sku", "unit", "quantity", "min_quantity", "cost_cents", "batch", "expires_at", "low_stock", "created_at"]
        read_only_fields = ["id", "quantity", "created_at"]


@transaction.atomic
def move_stock(item: InventoryItem, type_: str, quantity: int, reason: str, user) -> InventoryItem:
    if quantity <= 0 and type_ != StockMovement.Type.ADJUST:
        raise DomainError("Quantidade deve ser positiva")
    if type_ == StockMovement.Type.OUT and item.quantity < quantity:
        raise DomainError("Estoque insuficiente")
    delta = {"IN": quantity, "OUT": -quantity, "ADJUST": quantity - item.quantity}[type_]
    InventoryItem.objects.filter(id=item.id).update(quantity=F("quantity") + delta)
    StockMovement.objects.create(item=item, type=type_, quantity=quantity, reason=reason)
    audit(item.clinic, f"stock:{type_}", "InventoryItem", item.id, user=user, data={"quantity": quantity})
    item.refresh_from_db()
    return item


class InventoryItemViewSet(TenantViewSet):
    queryset = InventoryItem.objects.all()
    serializer_class = InventoryItemSerializer
    required_permissions = crud_permissions("inventory:read", "inventory:write")
    search_fields = ["name", "sku"]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.query_params.get("low") == "1":
            qs = qs.filter(quantity__lte=F("min_quantity"))
        return qs

    @action(detail=True, methods=["post"])
    @require("inventory:write")
    def move(self, request, pk=None):
        item = move_stock(self.get_object(), request.data.get("type", "IN"), int(request.data.get("quantity", 0)), request.data.get("reason", ""), request.user)
        return Response(self.get_serializer(item).data)

    @action(detail=True)
    @require("inventory:read")
    def movements(self, request, pk=None):
        return Response(StockMovementSerializer(self.get_object().movements.all()[:100], many=True).data)
