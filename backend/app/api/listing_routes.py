"""Harvest listing CRUD API routes."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.api.decorators import require_roles
from app.api.response import ResponseFormatter, get_container
from app.domain_constants import UserRole
from app.exceptions import ValidationError
from app.validators import ListingValidator


listings_bp = Blueprint("listings", __name__, url_prefix="/listings")


def _parse_optional_int(raw: str | None, name: str) -> int | None:
    if not raw:
        return None
    try:
        return int(raw)
    except ValueError as exc:
        raise ValidationError(f"Query parameter '{name}' must be an integer.") from exc


def _parse_optional_float(raw: str | None, name: str) -> float | None:
    if not raw:
        return None
    try:
        return float(raw)
    except ValueError as exc:
        raise ValidationError(f"Query parameter '{name}' must be numeric.") from exc


@listings_bp.get("")
def list_listings():
    filters = {
        "crop": request.args.get("crop"),
        "district": request.args.get("district"),
        "category": request.args.get("category"),
        "grade": request.args.get("grade"),
        "status": request.args.get("status"),
        "centre_id": _parse_optional_int(request.args.get("centre_id"), "centre_id"),
        "farmer_id": _parse_optional_int(request.args.get("farmer_id"), "farmer_id"),
        "max_price": _parse_optional_float(request.args.get("max_price"), "max_price"),
    }
    items = get_container().listings.list_listings(filters)
    return ResponseFormatter.ok(items)


@listings_bp.get("/<int:listing_id>")
def get_listing(listing_id: int):
    item = get_container().listings.get_listing(listing_id)
    return ResponseFormatter.ok(item)


@listings_bp.post("")
@require_roles(UserRole.FARMER.value)
def create_listing():
    data = ListingValidator.validate_create(request.get_json(silent=True))
    created = get_container().listings.create_listing(g.current_user, data)
    return ResponseFormatter.created(created)


@listings_bp.put("/<int:listing_id>")
@require_roles(UserRole.FARMER.value)
def update_listing(listing_id: int):
    updates = ListingValidator.validate_update(request.get_json(silent=True))
    updated = get_container().listings.update_listing(g.current_user, listing_id, updates)
    return ResponseFormatter.ok(updated)


@listings_bp.delete("/<int:listing_id>")
@require_roles(UserRole.FARMER.value)
def delete_listing(listing_id: int):
    get_container().listings.delete_listing(g.current_user, listing_id)
    return ResponseFormatter.ok({"deleted": True, "id": listing_id})
