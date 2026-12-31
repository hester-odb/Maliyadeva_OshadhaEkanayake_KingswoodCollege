"""Versioned API v1 blueprint registration."""

from __future__ import annotations

from flask import Blueprint

from app.api.agent_routes import agent_bp
from app.api.auth_routes import auth_bp
from app.api.health_routes import health_bp
from app.api.listing_routes import listings_bp
from app.api.market_routes import market_bp
from app.api.order_routes import orders_bp
from app.api.storage_routes import storage_bp


def create_api_blueprint() -> Blueprint:
    api_v1 = Blueprint("api_v1", __name__, url_prefix="/api/v1")
    api_v1.register_blueprint(health_bp)
    api_v1.register_blueprint(auth_bp)
    api_v1.register_blueprint(market_bp)
    api_v1.register_blueprint(listings_bp)
    api_v1.register_blueprint(orders_bp)
    api_v1.register_blueprint(storage_bp)
    api_v1.register_blueprint(agent_bp)
    return api_v1
