"""Market price board and Spoilage & Profit Optimizer service."""

from __future__ import annotations

from typing import Any

from app.exceptions import NotFoundError
from app.repositories.market_repo import EconomicCentreRepository, MarketPriceRepository


class MarketService:
    """Encapsulates DEC wholesale price lookups and post-harvest spoilage modeling."""

    # Cold storage cuts tropical ambient spoilage rate by ~82%
    _COLD_CHAIN_SPOILAGE_FACTOR = 0.18

    def __init__(
        self,
        centre_repo: EconomicCentreRepository,
        price_repo: MarketPriceRepository,
    ) -> None:
        self._centres = centre_repo
        self._prices = price_repo

    def list_centres(self) -> list[dict[str, Any]]:
        return [centre.to_dict() for centre in self._centres.list_ordered()]

    def list_prices(
        self,
        *,
        crop_name: str | None = None,
        centre_id: int | None = None,
        category: str | None = None,
    ) -> list[dict[str, Any]]:
        prices = self._prices.list_filtered(
            crop_name=crop_name,
            centre_id=centre_id,
            category=category,
        )
        return [price.to_dict() for price in prices]

    def list_crops(self) -> list[str]:
        return self._prices.list_distinct_crops()

    def simulate_spoilage_and_profit(self, params: dict[str, Any]) -> dict[str, Any]:
        """Compare net LKR profitability across Sri Lankan DECs with/without cold storage."""
        crop_name = params["crop_name"]
        quantity_kg = params["quantity_kg"]
        holding_days = params["holding_days"]
        use_cold_storage = params["use_cold_storage"]
        storage_rate = params["storage_rate_per_kg_day_lkr"]
        farm_cost_per_kg = params["farm_gate_cost_per_kg_lkr"]

        crop_prices = self._prices.find_for_crop_and_date(crop_name)
        if not crop_prices:
            raise NotFoundError(f"No market price records found for '{crop_name}'.")

        # Keep latest record per DEC
        latest_by_centre: dict[int, Any] = {}
        for row in crop_prices:
            if row.centre_id not in latest_by_centre:
                latest_by_centre[row.centre_id] = row

        total_production_cost = round(quantity_kg * farm_cost_per_kg, 2)
        comparisons: list[dict[str, Any]] = []

        for price_row in latest_by_centre.values():
            centre = price_row.centre
            ambient_rate = price_row.spoilage_rate_per_day
            effective_rate = (
                ambient_rate * self._COLD_CHAIN_SPOILAGE_FACTOR
                if use_cold_storage
                else ambient_rate
            )
            retained_ratio = max(0.0, (1.0 - effective_rate) ** holding_days)
            ambient_retained_ratio = max(0.0, (1.0 - ambient_rate) ** holding_days)

            sellable_kg = round(quantity_kg * retained_ratio, 2)
            spoiled_kg = round(quantity_kg - sellable_kg, 2)
            ambient_spoiled_kg = round(quantity_kg * (1.0 - ambient_retained_ratio), 2)

            storage_cost_lkr = (
                round(quantity_kg * storage_rate * holding_days, 2)
                if use_cold_storage
                else 0.0
            )
            transport_cost_lkr = round(
                quantity_kg * (centre.transport_cost_per_kg_base_lkr if centre else 6.0), 2
            )
            gross_revenue_lkr = round(sellable_kg * price_row.avg_price_lkr, 2)
            net_profit_lkr = round(
                gross_revenue_lkr
                - total_production_cost
                - storage_cost_lkr
                - transport_cost_lkr,
                2,
            )

            comparisons.append(
                {
                    "centre_id": price_row.centre_id,
                    "centre_name": centre.name if centre else "Unknown DEC",
                    "district": centre.district if centre else "",
                    "avg_price_lkr": round(price_row.avg_price_lkr, 2),
                    "sellable_kg": sellable_kg,
                    "spoiled_kg": spoiled_kg,
                    "spoilage_percent": round((1.0 - retained_ratio) * 100.0, 1),
                    "saved_kg_vs_ambient": round(
                        max(0.0, ambient_spoiled_kg - spoiled_kg), 2
                    ),
                    "storage_cost_lkr": storage_cost_lkr,
                    "transport_cost_lkr": transport_cost_lkr,
                    "gross_revenue_lkr": gross_revenue_lkr,
                    "net_profit_lkr": net_profit_lkr,
                }
            )

        comparisons.sort(key=lambda item: item["net_profit_lkr"], reverse=True)
        return {
            "crop_name": crop_name,
            "quantity_kg": quantity_kg,
            "holding_days": holding_days,
            "use_cold_storage": use_cold_storage,
            "production_cost_lkr": total_production_cost,
            "recommended_centre": comparisons[0] if comparisons else None,
            "comparisons": comparisons,
        }
