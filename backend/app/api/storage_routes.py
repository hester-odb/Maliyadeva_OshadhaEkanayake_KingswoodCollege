"""Cold-storage facilities & booking CRUD API routes."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.api.decorators import require_auth, require_roles
from app.api.response import ResponseFormatter, get_container
from app.domain_constants import UserRole
from app.exceptions import ValidationError
from app.validators import StorageValidator


storage_bp = Blueprint("storage", __name__, url_prefix="/storage")


@storage_bp.get("/facilities")
def list_facilities():
    district = request.args.get("district")
    raw_min = request.args.get("min_available_kg")
    raw_operator = request.args.get("operator_id")
    only_active = request.args.get("include_inactive") != "1"

    min_available_kg: float | None = None
    if raw_min:
        try:
            min_available_kg = float(raw_min)
        except ValueError as exc:
            raise ValidationError("Query parameter 'min_available_kg' must be numeric.") from exc

    operator_id: int | None = None
    if raw_operator:
        try:
            operator_id = int(raw_operator)
        except ValueError as exc:
            raise ValidationError("Query parameter 'operator_id' must be an integer.") from exc

    facilities = get_container().storage.list_facilities(
        district=district,
        min_available_kg=min_available_kg,
        operator_id=operator_id,
        only_active=only_active,
    )
    return ResponseFormatter.ok(facilities)


@storage_bp.post("/facilities")
@require_roles(UserRole.STORAGE_OPERATOR.value)
def create_facility():
    data = StorageValidator.validate_create_facility(request.get_json(silent=True))
    created = get_container().storage.create_facility(g.current_user, data)
    return ResponseFormatter.created(created)


@storage_bp.put("/facilities/<int:facility_id>")
@require_roles(UserRole.STORAGE_OPERATOR.value)
def update_facility(facility_id: int):
    updates = StorageValidator.validate_update_facility(request.get_json(silent=True))
    updated = get_container().storage.update_facility(
        g.current_user, facility_id, updates
    )
    return ResponseFormatter.ok(updated)


@storage_bp.delete("/facilities/<int:facility_id>")
@require_roles(UserRole.STORAGE_OPERATOR.value)
def delete_facility(facility_id: int):
    get_container().storage.delete_facility(g.current_user, facility_id)
    return ResponseFormatter.ok({"deleted": True, "id": facility_id})


@storage_bp.get("/bookings")
@require_auth
def list_bookings():
    bookings = get_container().storage.list_bookings_for_actor(g.current_user)
    return ResponseFormatter.ok(bookings)


@storage_bp.post("/bookings")
@require_roles(UserRole.FARMER.value)
def create_booking():
    data = StorageValidator.validate_create_booking(request.get_json(silent=True))
    created = get_container().storage.create_booking(g.current_user, data)
    return ResponseFormatter.created(created)


@storage_bp.patch("/bookings/<int:booking_id>/status")
@require_auth
def update_booking_status(booking_id: int):
    target_status = StorageValidator.validate_booking_status(request.get_json(silent=True))
    updated = get_container().storage.update_booking_status(
        g.current_user, booking_id, target_status
    )
    return ResponseFormatter.ok(updated)
