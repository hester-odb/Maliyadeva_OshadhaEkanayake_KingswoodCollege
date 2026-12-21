"""User ORM model with encapsulated password security and serialization."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db


class User(db.Model):
    __tablename__ = "users"

    id: int = db.Column(db.Integer, primary_key=True)
    full_name: str = db.Column(db.String(120), nullable=False)
    email: str = db.Column(db.String(160), unique=True, nullable=False, index=True)
    _password_hash: str = db.Column("password_hash", db.String(256), nullable=False)
    role: str = db.Column(db.String(32), nullable=False, index=True)
    district: str = db.Column(db.String(64), nullable=False)
    phone_mock: str = db.Column(db.String(32), nullable=False, default="070-0000000")
    created_at: datetime = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    listings = db.relationship(
        "HarvestListing",
        back_populates="farmer",
        cascade="all, delete-orphan",
        lazy="select",
    )
    orders = db.relationship(
        "PurchaseOrder",
        back_populates="buyer",
        cascade="all, delete-orphan",
        lazy="select",
    )
    facilities = db.relationship(
        "ColdStorageFacility",
        back_populates="operator",
        cascade="all, delete-orphan",
        lazy="select",
    )
    storage_bookings = db.relationship(
        "StorageBooking",
        back_populates="farmer",
        cascade="all, delete-orphan",
        lazy="select",
    )

    def set_password(self, raw_password: str) -> None:
        if len(raw_password) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        self._password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self._password_hash, raw_password)

    def to_dict(self, include_private: bool = False) -> dict[str, Any]:
        data: dict[str, Any] = {
            "id": self.id,
            "full_name": self.full_name,
            "role": self.role,
            "district": self.district,
        }
        if include_private:
            data["email"] = self.email
            data["phone_mock"] = self.phone_mock
            data["created_at"] = self.created_at.isoformat()
        return data
