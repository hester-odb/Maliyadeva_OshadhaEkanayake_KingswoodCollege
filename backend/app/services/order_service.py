"""Purchase Order business service encapsulating stock reservation & workflow transitions."""

from __future__ import annotations

from typing import Any

from app.domain_constants import OrderStatus, UserRole
from app.exceptions import AuthorizationError, ConflictError
from app.models.order import PurchaseOrder
from app.models.user import User
from app.repositories.listing_repo import ListingRepository
from app.repositories.order_repo import OrderRepository


class OrderService:
    """Encapsulates direct farm-to-buyer order lifecycle and atomic inventory adjustments."""

    def __init__(
        self,
        order_repo: OrderRepository,
        listing_repo: ListingRepository,
    ) -> None:
        self._orders = order_repo
        self._listings = listing_repo

    def list_orders_for_actor(self, actor: User) -> list[dict[str, Any]]:
        if actor.role == UserRole.FARMER.value:
            orders = self._orders.list_for_farmer(actor.id)
        elif actor.role == UserRole.BUYER.value:
            orders = self._orders.list_for_buyer(actor.id)
        else:
            orders = []
        return [order.to_dict() for order in orders]

    def create_order(self, actor: User, data: dict[str, Any]) -> dict[str, Any]:
        if actor.role != UserRole.BUYER.value:
            raise AuthorizationError("Only registered buyers can place harvest purchase orders.")

        listing = self._listings.get_or_404(data["listing_id"], label="Harvest listing")
        if listing.farmer_id == actor.id:
            raise ConflictError("You cannot place an order on your own harvest listing.")

        qty_kg = data["quantity_kg"]
        listing.reserve_quantity(qty_kg)

        unit_price = listing.price_per_kg_lkr
        total_price = round(qty_kg * unit_price, 2)

        order = PurchaseOrder(
            listing_id=listing.id,
            buyer_id=actor.id,
            quantity_kg=qty_kg,
            unit_price_lkr=unit_price,
            total_price_lkr=total_price,
            delivery_district=data["delivery_district"],
            notes=data["notes"],
            status=OrderStatus.PENDING.value,
        )
        self._orders.add(order)
        self._orders.commit()
        return order.to_dict()

    def update_order_status(
        self, actor: User, order_id: int, target_status: str
    ) -> dict[str, Any]:
        order = self._orders.get_or_404(order_id, label="Purchase order")
        listing = order.listing
        is_buyer = order.buyer_id == actor.id
        is_farmer = listing is not None and listing.farmer_id == actor.id

        if not is_buyer and not is_farmer:
            raise AuthorizationError("You are not authorized to update this order.")

        if is_buyer and not is_farmer:
            if target_status != OrderStatus.CANCELLED.value:
                raise AuthorizationError("Buyers may only cancel their pending orders.")
            if order.status != OrderStatus.PENDING.value:
                raise ConflictError("Only pending orders can be cancelled by the buyer.")

        order.transition_to(target_status)

        if target_status == OrderStatus.CANCELLED.value and listing is not None:
            listing.release_quantity(order.quantity_kg)

        self._orders.commit()
        return order.to_dict()
