"""Economic Centre wholesale market price & spoilage simulation routes."""

from __future__ import annotations

from flask import Blueprint, request

from app.api.response import ResponseFormatter, get_container
from app.exceptions import ValidationError
from app.validators import MarketValidator


market_bp = Blueprint("market", __name__, url_prefix="/market")


@market_bp.get("/centres")
def list_centres():
    centres = get_container().market.list_centres()
    return ResponseFormatter.ok(centres)


@market_bp.get("/crops")
def list_crops():
    crops = get_container().market.list_crops()
    return ResponseFormatter.ok(crops)


@market_bp.get("/prices")
def list_prices():
    crop_name = request.args.get("crop")
    category = request.args.get("category")
    raw_centre_id = request.args.get("centre_id")
    centre_id: int | None = None
    if raw_centre_id:
        try:
            centre_id = int(raw_centre_id)
        except ValueError as exc:
            raise ValidationError("Query parameter 'centre_id' must be an integer.") from exc

    prices = get_container().market.list_prices(
        crop_name=crop_name,
        centre_id=centre_id,
        category=category,
    )
    return ResponseFormatter.ok(prices)


@market_bp.post("/simulate-profit")
def simulate_profit():
    params = MarketValidator.validate_simulation(request.get_json(silent=True))
    report = get_container().market.simulate_spoilage_and_profit(params)
    return ResponseFormatter.ok(report)
