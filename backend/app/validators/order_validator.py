"""Purchase order validators."""

from __future__ import annotations

from typing import Any

from app.domain_constants import OrderStatus
from app.validators.base import BaseValidator


class OrderValidator(BaseValidator):
    ALLOWED_STATUSES: tuple[str, ...] = (
        OrderStatus.PENDING.value,
        OrderStatus.ACCEPTED.value,
        OrderStatus.IN_TRANSIT.value,
        OrderStatus.COMPLETED.value,
        OrderStatus.CANCELLED.value,
    )

    @classmethod
    def validate_create(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        return {
            "listing_id": cls.require_int(data, "listing_id", min_val=1, max_val=100_000),
            "quantity_kg": cls.require_float(data, "quantity_kg", min_val=5.0, max_val=250_000.0),
            "delivery_district": cls.require_district(data, "delivery_district"),
            "notes": cls.optional_str(data, "notes", max_len=300, default=""),
        }

    @classmethod
    def validate_status_update(cls, payload: Any) -> str:
        data = cls.require_dict(payload)
        return cls.require_choice(data, "status", cls.ALLOWED_STATUSES)
