"""Purchase Order ORM model with encapsulated status transitions."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.domain_constants import OrderStatus
from app.exceptions import ConflictError
from app.extensions import db


_ALLOWED_ORDER_TRANSITIONS: dict[str, set[str]] = {
    OrderStatus.PENDING.value: {OrderStatus.ACCEPTED.value, OrderStatus.CANCELLED.value},
    OrderStatus.ACCEPTED.value: {OrderStatus.IN_TRANSIT.value, OrderStatus.CANCELLED.value},
    OrderStatus.IN_TRANSIT.value: {OrderStatus.COMPLETED.value},
    OrderStatus.COMPLETED.value: set(),
    OrderStatus.CANCELLED.value: set(),
}


class PurchaseOrder(db.Model):
    __tablename__ = "purchase_orders"
    __table_args__ = (
        db.CheckConstraint("quantity_kg > 0", name="ck_order_qty_positive"),
        db.CheckConstraint("total_price_lkr > 0", name="ck_order_total_positive"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    listing_id: int = db.Column(
        db.Integer, db.ForeignKey("harvest_listings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    buyer_id: int = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    quantity_kg: float = db.Column(db.Float, nullable=False)
    unit_price_lkr: float = db.Column(db.Float, nullable=False)
    total_price_lkr: float = db.Column(db.Float, nullable=False)
    delivery_district: str = db.Column(db.String(64), nullable=False)
    notes: str = db.Column(db.String(300), nullable=False, default="")
    status: str = db.Column(
        db.String(24), nullable=False, default=OrderStatus.PENDING.value, index=True
    )
    created_at: datetime = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    listing = db.relationship("HarvestListing", back_populates="orders")
    buyer = db.relationship("User", back_populates="orders")

    def transition_to(self, target_status: str) -> None:
        """Enforce legal order state machine transitions."""
        allowed = _ALLOWED_ORDER_TRANSITIONS.get(self.status, set())
        if target_status not in allowed:
            raise ConflictError(
                f"Cannot transition order from '{self.status}' to '{target_status}'."
            )
        self.status = target_status

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "listing_id": self.listing_id,
            "crop_name": self.listing.crop_name if self.listing else None,
            "farmer_id": self.listing.farmer_id if self.listing else None,
            "farmer_name": (
                self.listing.farmer.full_name
                if self.listing and self.listing.farmer
                else None
            ),
            "buyer_id": self.buyer_id,
            "buyer_name": self.buyer.full_name if self.buyer else None,
            "quantity_kg": round(self.quantity_kg, 2),
            "unit_price_lkr": round(self.unit_price_lkr, 2),
            "total_price_lkr": round(self.total_price_lkr, 2),
            "delivery_district": self.delivery_district,
            "notes": self.notes,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
        }
