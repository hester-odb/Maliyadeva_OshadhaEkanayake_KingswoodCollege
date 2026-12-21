"""Market analytics & spoilage simulation input validators."""

from __future__ import annotations

from typing import Any

from app.validators.base import BaseValidator


class MarketValidator(BaseValidator):
    @classmethod
    def validate_simulation(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        use_cold_storage = bool(data.get("use_cold_storage", False))
        storage_rate = 0.0
        if use_cold_storage:
            storage_rate = cls.require_float(
                data, "storage_rate_per_kg_day_lkr", min_val=0.5, max_val=100.0
            )
        return {
            "crop_name": cls.require_str(data, "crop_name", min_len=2, max_len=100),
            "quantity_kg": cls.require_float(data, "quantity_kg", min_val=10.0, max_val=250_000.0),
            "holding_days": cls.require_int(data, "holding_days", min_val=0, max_val=30),
            "use_cold_storage": use_cold_storage,
            "storage_rate_per_kg_day_lkr": storage_rate,
            "farm_gate_cost_per_kg_lkr": cls.require_float(
                data, "farm_gate_cost_per_kg_lkr", min_val=1.0, max_val=20_000.0
            ),
        }
