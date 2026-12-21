"""Purchase Order API routes."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.api.decorators import require_auth, require_roles
from app.api.response import ResponseFormatter, get_container
from app.domain_constants import UserRole
from app.validators import OrderValidator


orders_bp = Blueprint("orders", __name__, url_prefix="/orders")


@orders_bp.get("")
@require_auth
def list_my_orders():
    orders = get_container().orders.list_orders_for_actor(g.current_user)
    return ResponseFormatter.ok(orders)


@orders_bp.post("")
@require_roles(UserRole.BUYER.value)
def create_order():
    data = OrderValidator.validate_create(request.get_json(silent=True))
    created = get_container().orders.create_order(g.current_user, data)
    return ResponseFormatter.created(created)


@orders_bp.patch("/<int:order_id>/status")
@require_auth
def update_order_status(order_id: int):
    target_status = OrderValidator.validate_status_update(request.get_json(silent=True))
    updated = get_container().orders.update_order_status(
        g.current_user, order_id, target_status
    )
    return ResponseFormatter.ok(updated)
