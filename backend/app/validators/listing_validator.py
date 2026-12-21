"""Harvest listing payload validators."""

from __future__ import annotations

from typing import Any

from app.domain_constants import CROP_CATEGORIES, CropGrade, ListingStatus
from app.exceptions import ValidationError
from app.validators.base import BaseValidator


class ListingValidator(BaseValidator):
    ALLOWED_GRADES: tuple[str, ...] = (
        CropGrade.GRADE_A.value,
        CropGrade.GRADE_B.value,
        CropGrade.GRADE_C.value,
    )
    ALLOWED_UPDATABLE_STATUSES: tuple[str, ...] = (
        ListingStatus.ACTIVE.value,
        ListingStatus.RESERVED.value,
        ListingStatus.ARCHIVED.value,
    )

    @classmethod
    def validate_create(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        centre_id = data.get("centre_id")
        parsed_centre_id: int | None = None
        if centre_id is not None and centre_id != "":
            parsed_centre_id = cls.require_int(data, "centre_id", min_val=1, max_val=100_000)

        return {
            "crop_name": cls.require_str(data, "crop_name", min_len=2, max_len=100),
            "category": cls.require_choice(data, "category", CROP_CATEGORIES),
            "grade": cls.require_choice(data, "grade", cls.ALLOWED_GRADES),
            "quantity_kg": cls.require_float(data, "quantity_kg", min_val=5.0, max_val=250_000.0),
            "price_per_kg_lkr": cls.require_float(
                data, "price_per_kg_lkr", min_val=10.0, max_val=25_000.0
            ),
            "harvest_date": cls.require_iso_date(data, "harvest_date"),
            "shelf_life_days": cls.require_int(data, "shelf_life_days", min_val=1, max_val=180),
            "district": cls.require_district(data, "district"),
            "centre_id": parsed_centre_id,
            "description": cls.optional_str(data, "description", max_len=500, default=""),
        }

    @classmethod
    def validate_update(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        updates: dict[str, Any] = {}
        if "crop_name" in data:
            updates["crop_name"] = cls.require_str(data, "crop_name", min_len=2, max_len=100)
        if "category" in data:
            updates["category"] = cls.require_choice(data, "category", CROP_CATEGORIES)
        if "grade" in data:
            updates["grade"] = cls.require_choice(data, "grade", cls.ALLOWED_GRADES)
        if "quantity_kg" in data:
            updates["quantity_kg"] = cls.require_float(
                data, "quantity_kg", min_val=5.0, max_val=250_000.0
            )
        if "price_per_kg_lkr" in data:
            updates["price_per_kg_lkr"] = cls.require_float(
                data, "price_per_kg_lkr", min_val=10.0, max_val=25_000.0
            )
        if "shelf_life_days" in data:
            updates["shelf_life_days"] = cls.require_int(
                data, "shelf_life_days", min_val=1, max_val=180
            )
        if "district" in data:
            updates["district"] = cls.require_district(data, "district")
        if "description" in data:
            updates["description"] = cls.optional_str(data, "description", max_len=500)
        if "status" in data:
            updates["status"] = cls.require_choice(data, "status", cls.ALLOWED_UPDATABLE_STATUSES)
        if "centre_id" in data:
            raw_cid = data.get("centre_id")
            updates["centre_id"] = (
                None
                if raw_cid is None or raw_cid == ""
                else cls.require_int(data, "centre_id", min_val=1, max_val=100_000)
            )
        if not updates:
            raise ValidationError("At least one valid field is required to update a listing.")
        return updates
