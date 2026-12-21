"""Economic Centre & Daily Wholesale Market Price ORM models."""

from __future__ import annotations

from datetime import date
from typing import Any

from app.extensions import db


class EconomicCentre(db.Model):
    __tablename__ = "economic_centres"

    id: int = db.Column(db.Integer, primary_key=True)
    name: str = db.Column(db.String(120), unique=True, nullable=False)
    district: str = db.Column(db.String(64), nullable=False, index=True)
    province: str = db.Column(db.String(64), nullable=False)
    operating_hours: str = db.Column(db.String(64), nullable=False, default="04:00 - 20:00")
    transport_cost_per_kg_base_lkr: float = db.Column(db.Float, nullable=False, default=6.0)

    prices = db.relationship(
        "MarketPrice",
        back_populates="centre",
        cascade="all, delete-orphan",
        lazy="select",
    )
    listings = db.relationship(
        "HarvestListing",
        back_populates="centre",
        lazy="select",
    )

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "district": self.district,
            "province": self.province,
            "operating_hours": self.operating_hours,
            "transport_cost_per_kg_base_lkr": round(self.transport_cost_per_kg_base_lkr, 2),
        }


class MarketPrice(db.Model):
    __tablename__ = "market_prices"
    __table_args__ = (
        db.UniqueConstraint("centre_id", "crop_name", "recorded_date", name="uq_centre_crop_date"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    centre_id: int = db.Column(
        db.Integer, db.ForeignKey("economic_centres.id", ondelete="CASCADE"), nullable=False, index=True
    )
    crop_name: str = db.Column(db.String(100), nullable=False, index=True)
    category: str = db.Column(db.String(64), nullable=False)
    unit: str = db.Column(db.String(16), nullable=False, default="kg")
    min_price_lkr: float = db.Column(db.Float, nullable=False)
    max_price_lkr: float = db.Column(db.Float, nullable=False)
    avg_price_lkr: float = db.Column(db.Float, nullable=False)
    spoilage_rate_per_day: float = db.Column(db.Float, nullable=False, default=0.06)
    recorded_date: date = db.Column(db.Date, nullable=False, default=date.today, index=True)

    centre = db.relationship("EconomicCentre", back_populates="prices")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "centre_id": self.centre_id,
            "centre_name": self.centre.name if self.centre else None,
            "centre_district": self.centre.district if self.centre else None,
            "crop_name": self.crop_name,
            "category": self.category,
            "unit": self.unit,
            "min_price_lkr": round(self.min_price_lkr, 2),
            "max_price_lkr": round(self.max_price_lkr, 2),
            "avg_price_lkr": round(self.avg_price_lkr, 2),
            "spoilage_rate_per_day": round(self.spoilage_rate_per_day, 4),
            "recorded_date": self.recorded_date.isoformat(),
        }
