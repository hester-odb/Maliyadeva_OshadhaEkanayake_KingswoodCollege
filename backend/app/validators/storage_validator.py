"""Cold-storage facility and booking validators."""

from __future__ import annotations

from datetime import date
from typing import Any

from app.domain_constants import BookingStatus
from app.exceptions import ValidationError
from app.validators.base import BaseValidator


class StorageValidator(BaseValidator):
    ALLOWED_BOOKING_STATUSES: tuple[str, ...] = (
        BookingStatus.CONFIRMED.value,
        BookingStatus.COMPLETED.value,
        BookingStatus.CANCELLED.value,
    )

    @classmethod
    def validate_create_facility(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        return {
            "name": cls.require_str(data, "name", min_len=3, max_len=140),
            "district": cls.require_district(data, "district"),
            "address": cls.require_str(data, "address", min_len=5, max_len=220),
            "temperature_range_c": cls.require_str(
                data, "temperature_range_c", min_len=2, max_len=32
            ),
            "total_capacity_kg": cls.require_float(
                data, "total_capacity_kg", min_val=100.0, max_val=2_000_000.0
            ),
            "rate_per_kg_day_lkr": cls.require_float(
                data, "rate_per_kg_day_lkr", min_val=0.5, max_val=500.0
            ),
        }

    @classmethod
    def validate_update_facility(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        updates: dict[str, Any] = {}
        if "name" in data:
            updates["name"] = cls.require_str(data, "name", min_len=3, max_len=140)
        if "district" in data:
            updates["district"] = cls.require_district(data, "district")
        if "address" in data:
            updates["address"] = cls.require_str(data, "address", min_len=5, max_len=220)
        if "temperature_range_c" in data:
            updates["temperature_range_c"] = cls.require_str(
                data, "temperature_range_c", min_len=2, max_len=32
            )
        if "rate_per_kg_day_lkr" in data:
            updates["rate_per_kg_day_lkr"] = cls.require_float(
                data, "rate_per_kg_day_lkr", min_val=0.5, max_val=500.0
            )
        if "total_capacity_kg" in data:
            updates["total_capacity_kg"] = cls.require_float(
                data, "total_capacity_kg", min_val=100.0, max_val=2_000_000.0
            )
        if "is_active" in data:
            raw_active = data.get("is_active")
            if not isinstance(raw_active, bool):
                raise ValidationError(
                    "Field 'is_active' must be a boolean.",
                    details={"field": "is_active"},
                )
            updates["is_active"] = raw_active
        if not updates:
            raise ValidationError("At least one valid field is required to update the facility.")
        return updates

    @classmethod
    def validate_create_booking(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        start_dt = cls.require_iso_date(data, "start_date")
        if start_dt < date.today():
            raise ValidationError(
                "Storage booking start date cannot be in the past.",
                details={"field": "start_date"},
            )
        return {
            "facility_id": cls.require_int(data, "facility_id", min_val=1, max_val=100_000),
            "crop_name": cls.require_str(data, "crop_name", min_len=2, max_len=100),
            "quantity_kg": cls.require_float(data, "quantity_kg", min_val=10.0, max_val=500_000.0),
            "duration_days": cls.require_int(data, "duration_days", min_val=1, max_val=180),
            "start_date": start_dt,
        }

    @classmethod
    def validate_booking_status(cls, payload: Any) -> str:
        data = cls.require_dict(payload)
        return cls.require_choice(data, "status", cls.ALLOWED_BOOKING_STATUSES)
