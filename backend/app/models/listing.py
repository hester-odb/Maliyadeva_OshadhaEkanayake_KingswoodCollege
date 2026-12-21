"""Harvest Listing ORM model with encapsulated inventory state management."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any

from app.domain_constants import ListingStatus
from app.exceptions import ConflictError, ValidationError
from app.extensions import db


class HarvestListing(db.Model):
    __tablename__ = "harvest_listings"
    __table_args__ = (
        db.CheckConstraint("quantity_kg > 0", name="ck_listing_qty_positive"),
        db.CheckConstraint("available_kg >= 0", name="ck_listing_avail_non_negative"),
        db.CheckConstraint("price_per_kg_lkr > 0", name="ck_listing_price_positive"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    farmer_id: int = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    centre_id: int | None = db.Column(
        db.Integer, db.ForeignKey("economic_centres.id", ondelete="SET NULL"), nullable=True, index=True
    )
    crop_name: str = db.Column(db.String(100), nullable=False, index=True)
    category: str = db.Column(db.String(64), nullable=False)
    grade: str = db.Column(db.String(8), nullable=False, default="A")
    quantity_kg: float = db.Column(db.Float, nullable=False)
    available_kg: float = db.Column(db.Float, nullable=False)
    price_per_kg_lkr: float = db.Column(db.Float, nullable=False)
    harvest_date: date = db.Column(db.Date, nullable=False)
    shelf_life_days: int = db.Column(db.Integer, nullable=False, default=5)
    district: str = db.Column(db.String(64), nullable=False, index=True)
    description: str = db.Column(db.String(500), nullable=False, default="")
    status: str = db.Column(
        db.String(24), nullable=False, default=ListingStatus.ACTIVE.value, index=True
    )
    created_at: datetime = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    farmer = db.relationship("User", back_populates="listings")
    centre = db.relationship("EconomicCentre", back_populates="listings")
    orders = db.relationship(
        "PurchaseOrder",
        back_populates="listing",
        cascade="all, delete-orphan",
        lazy="select",
    )

    def reserve_quantity(self, requested_kg: float) -> None:
        """Atomically deduct available quantity and synchronize listing status."""
        if self.status in {ListingStatus.SOLD_OUT.value, ListingStatus.ARCHIVED.value}:
            raise ConflictError("This harvest listing is no longer available for orders.")
        if requested_kg <= 0:
            raise ValidationError("Order quantity must be greater than zero.")
        if requested_kg > self.available_kg:
            raise ConflictError(
                f"Requested {requested_kg:.1f} kg exceeds available stock ({self.available_kg:.1f} kg)."
            )
        self.available_kg = round(self.available_kg - requested_kg, 2)
        if self.available_kg <= 0:
            self.available_kg = 0.0
            self.status = ListingStatus.SOLD_OUT.value

    def release_quantity(self, cancelled_kg: float) -> None:
        """Restore stock when an order is cancelled."""
        if cancelled_kg <= 0:
            return
        self.available_kg = round(min(self.quantity_kg, self.available_kg + cancelled_kg), 2)
        if self.available_kg > 0 and self.status == ListingStatus.SOLD_OUT.value:
            self.status = ListingStatus.ACTIVE.value

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "farmer_id": self.farmer_id,
            "farmer_name": self.farmer.full_name if self.farmer else None,
            "centre_id": self.centre_id,
            "centre_name": self.centre.name if self.centre else None,
            "crop_name": self.crop_name,
            "category": self.category,
            "grade": self.grade,
            "quantity_kg": round(self.quantity_kg, 2),
            "available_kg": round(self.available_kg, 2),
            "price_per_kg_lkr": round(self.price_per_kg_lkr, 2),
            "harvest_date": self.harvest_date.isoformat(),
            "shelf_life_days": self.shelf_life_days,
            "district": self.district,
            "description": self.description,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
        }
