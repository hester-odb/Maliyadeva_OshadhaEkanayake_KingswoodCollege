"""Authentication API routes."""

from __future__ import annotations

from flask import Blueprint, g, request

from app.api.decorators import require_auth
from app.api.response import ResponseFormatter, get_container
from app.validators import AuthValidator


auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


@auth_bp.post("/register")
def register():
    validated = AuthValidator.validate_register(request.get_json(silent=True))
    result = get_container().auth.register(validated)
    return ResponseFormatter.created(result)


@auth_bp.post("/login")
def login():
    validated = AuthValidator.validate_login(request.get_json(silent=True))
    result = get_container().auth.login(validated["email"], validated["password"])
    return ResponseFormatter.ok(result)


@auth_bp.get("/me")
@require_auth
def get_current_profile():
    return ResponseFormatter.ok({"user": g.current_user.to_dict(include_private=True)})
