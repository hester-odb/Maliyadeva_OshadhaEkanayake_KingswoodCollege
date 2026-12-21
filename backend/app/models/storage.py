"""Cold-Storage Facility & Storage Booking ORM models with encapsulated capacity guards."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any

from app.domain_constants import BookingStatus
from app.exceptions import ConflictError, ValidationError
from app.extensions import db


_ALLOWED_BOOKING_TRANSITIONS: dict[str, set[str]] = {
    BookingStatus.CONFIRMED.value: {
        BookingStatus.COMPLETED.value,
        BookingStatus.CANCELLED.value,
    },
    BookingStatus.COMPLETED.value: set(),
    BookingStatus.CANCELLED.value: set(),
}


class ColdStorageFacility(db.Model):
    __tablename__ = "cold_storage_facilities"
    __table_args__ = (
        db.CheckConstraint("total_capacity_kg > 0", name="ck_facility_total_positive"),
        db.CheckConstraint("available_capacity_kg >= 0", name="ck_facility_avail_non_negative"),
        db.CheckConstraint("rate_per_kg_day_lkr > 0", name="ck_facility_rate_positive"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    operator_id: int = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: str = db.Column(db.String(140), nullable=False)
    district: str = db.Column(db.String(64), nullable=False, index=True)
    address: str = db.Column(db.String(220), nullable=False)
    temperature_range_c: str = db.Column(db.String(32), nullable=False, default="2°C - 6°C")
    total_capacity_kg: float = db.Column(db.Float, nullable=False)
    available_capacity_kg: float = db.Column(db.Float, nullable=False)
    rate_per_kg_day_lkr: float = db.Column(db.Float, nullable=False)
    is_active: bool = db.Column(db.Boolean, nullable=False, default=True)
    created_at: datetime = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    operator = db.relationship("User", back_populates="facilities")
    bookings = db.relationship(
        "StorageBooking",
        back_populates="facility",
        cascade="all, delete-orphan",
        lazy="select",
    )

    @property
    def utilization_percent(self) -> float:
        if self.total_capacity_kg <= 0:
            return 0.0
        used = self.total_capacity_kg - self.available_capacity_kg
        return round((used / self.total_capacity_kg) * 100.0, 1)

    def reserve_capacity(self, qty_kg: float) -> None:
        if not self.is_active:
            raise ConflictError("This cold-storage facility is currently inactive.")
        if qty_kg <= 0:
            raise ValidationError("Storage quantity must be greater than zero.")
        if qty_kg > self.available_capacity_kg:
            raise ConflictError(
                f"Requested {qty_kg:.1f} kg exceeds available facility capacity ({self.available_capacity_kg:.1f} kg)."
            )
        self.available_capacity_kg = round(self.available_capacity_kg - qty_kg, 2)

    def release_capacity(self, qty_kg: float) -> None:
        if qty_kg <= 0:
            return
        self.available_capacity_kg = round(
            min(self.total_capacity_kg, self.available_capacity_kg + qty_kg), 2
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "operator_id": self.operator_id,
            "operator_name": self.operator.full_name if self.operator else None,
            "name": self.name,
            "district": self.district,
            "address": self.address,
            "temperature_range_c": self.temperature_range_c,
            "total_capacity_kg": round(self.total_capacity_kg, 2),
            "available_capacity_kg": round(self.available_capacity_kg, 2),
            "utilization_percent": self.utilization_percent,
            "rate_per_kg_day_lkr": round(self.rate_per_kg_day_lkr, 2),
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat(),
        }


class StorageBooking(db.Model):
    __tablename__ = "storage_bookings"
    __table_args__ = (
        db.CheckConstraint("quantity_kg > 0", name="ck_booking_qty_positive"),
        db.CheckConstraint("duration_days > 0", name="ck_booking_days_positive"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    facility_id: int = db.Column(
        db.Integer,
        db.ForeignKey("cold_storage_facilities.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    farmer_id: int = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    crop_name: str = db.Column(db.String(100), nullable=False)
    quantity_kg: float = db.Column(db.Float, nullable=False)
    duration_days: int = db.Column(db.Integer, nullable=False)
    start_date: date = db.Column(db.Date, nullable=False)
    total_cost_lkr: float = db.Column(db.Float, nullable=False)
    status: str = db.Column(
        db.String(24), nullable=False, default=BookingStatus.CONFIRMED.value, index=True
    )
    created_at: datetime = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    facility = db.relationship("ColdStorageFacility", back_populates="bookings")
    farmer = db.relationship("User", back_populates="storage_bookings")

    def transition_to(self, target_status: str) -> None:
        allowed = _ALLOWED_BOOKING_TRANSITIONS.get(self.status, set())
        if target_status not in allowed:
            raise ConflictError(
                f"Cannot transition booking from '{self.status}' to '{target_status}'."
            )
        self.status = target_status

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "facility_id": self.facility_id,
            "facility_name": self.facility.name if self.facility else None,
            "facility_district": self.facility.district if self.facility else None,
            "operator_id": self.facility.operator_id if self.facility else None,
            "farmer_id": self.farmer_id,
            "farmer_name": self.farmer.full_name if self.farmer else None,
            "crop_name": self.crop_name,
            "quantity_kg": round(self.quantity_kg, 2),
            "duration_days": self.duration_days,
            "start_date": self.start_date.isoformat(),
            "total_cost_lkr": round(self.total_cost_lkr, 2),
            "status": self.status,
            "created_at": self.created_at.isoformat(),
        }
