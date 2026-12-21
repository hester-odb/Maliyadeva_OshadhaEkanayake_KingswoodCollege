"""Health check & Sri Lankan domain metadata endpoints."""

from __future__ import annotations

from flask import Blueprint

from app.api.response import ResponseFormatter
from app.domain_constants import CROP_CATEGORIES, SRI_LANKA_DISTRICTS


health_bp = Blueprint("health", __name__)


@health_bp.get("/health")
def health_check():
    return ResponseFormatter.ok({"status": "healthy", "service": "govilink-api"})


@health_bp.get("/meta/constants")
def get_domain_constants():
    return ResponseFormatter.ok(
        {
            "districts": list(SRI_LANKA_DISTRICTS),
            "categories": list(CROP_CATEGORIES),
            "grades": ["A", "B", "C"],
            "roles": ["farmer", "buyer", "storage_operator"],
        }
    )
