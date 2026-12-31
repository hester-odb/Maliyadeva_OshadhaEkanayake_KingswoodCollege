"""Automated pytest suite verifying encapsulation, validation, CRUD, RBAC, and business logic."""

from __future__ import annotations

from datetime import date, timedelta
import pytest

from app import create_app
from app.config import AppConfig
from app.extensions import db
from app.models import EconomicCentre, MarketPrice


@pytest.fixture()
def client():
    app = create_app(AppConfig(testing=True))
    with app.app_context():
        centre = EconomicCentre(
            name="Dambulla Dedicated Economic Centre",
            district="Matale",
            province="Central",
            operating_hours="04:00 - 22:00",
            transport_cost_per_kg_base_lkr=8.5,
        )
        db.session.add(centre)
        db.session.flush()
        db.session.add(
            MarketPrice(
                centre_id=centre.id,
                crop_name="Tomato",
                category="Upcountry Vegetables",
                unit="kg",
                min_price_lkr=160.0,
                max_price_lkr=210.0,
                avg_price_lkr=185.0,
                spoilage_rate_per_day=0.14,
                recorded_date=date.today(),
            )
        )
        db.session.commit()

    with app.test_client() as test_client:
        yield test_client


def _register_and_token(client, *, email: str, role: str, district: str = "Matale") -> str:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": f"Test {role}",
            "email": email,
            "password": "StrongPassword123!",
            "role": role,
            "district": district,
            "phone_mock": "070-1234567",
        },
    )
    assert res.status_code == 201
    return res.get_json()["data"]["token"]


def test_health_and_constants(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.get_json()["data"]["status"] == "healthy"


def test_validation_rejects_bad_registration(client):
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "A",
            "email": "not-an-email",
            "password": "short",
            "role": "farmer",
            "district": "Atlantis",
        },
    )
    assert res.status_code == 422
    assert res.get_json()["success"] is False


def test_full_listing_order_and_stock_lifecycle(client):
    farmer_token = _register_and_token(client, email="f1@govilink.lk", role="farmer")
    buyer_token = _register_and_token(
        client, email="b1@govilink.lk", role="buyer", district="Colombo"
    )

    # Buyer cannot create a harvest listing
    forbidden = client.post(
        "/api/v1/listings",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "crop_name": "Tomato",
            "category": "Upcountry Vegetables",
            "grade": "A",
            "quantity_kg": 200,
            "price_per_kg_lkr": 180,
            "harvest_date": date.today().isoformat(),
            "shelf_life_days": 5,
            "district": "Matale",
        },
    )
    assert forbidden.status_code == 403

    # Farmer creates a harvest listing
    create_res = client.post(
        "/api/v1/listings",
        headers={"Authorization": f"Bearer {farmer_token}"},
        json={
            "crop_name": "Tomato",
            "category": "Upcountry Vegetables",
            "grade": "A",
            "quantity_kg": 500,
            "price_per_kg_lkr": 180,
            "harvest_date": date.today().isoformat(),
            "shelf_life_days": 5,
            "district": "Matale",
            "centre_id": 1,
            "description": "Fresh Dambulla batch",
        },
    )
    assert create_res.status_code == 201
    listing_id = create_res.get_json()["data"]["id"]

    # Buyer places an order for 200 kg -> available drops to 300 kg
    order_res = client.post(
        "/api/v1/orders",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "quantity_kg": 200,
            "delivery_district": "Colombo",
            "notes": "Morning delivery",
        },
    )
    assert order_res.status_code == 201
    order_data = order_res.get_json()["data"]
    assert order_data["total_price_lkr"] == 36000.0

    listing_after = client.get(f"/api/v1/listings/{listing_id}").get_json()["data"]
    assert listing_after["available_kg"] == 300.0

    # Buyer cancels pending order -> stock returns to 500 kg
    cancel_res = client.patch(
        f"/api/v1/orders/{order_data['id']}/status",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={"status": "cancelled"},
    )
    assert cancel_res.status_code == 200
    listing_restored = client.get(f"/api/v1/listings/{listing_id}").get_json()["data"]
    assert listing_restored["available_kg"] == 500.0

    # Farmer updates & deletes listing
    upd_res = client.put(
        f"/api/v1/listings/{listing_id}",
        headers={"Authorization": f"Bearer {farmer_token}"},
        json={"price_per_kg_lkr": 175.0},
    )
    assert upd_res.status_code == 200
    assert upd_res.get_json()["data"]["price_per_kg_lkr"] == 175.0

    del_res = client.delete(
        f"/api/v1/listings/{listing_id}",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert del_res.status_code == 200


def test_cold_storage_capacity_and_spoilage_simulation(client):
    operator_token = _register_and_token(
        client, email="op1@govilink.lk", role="storage_operator"
    )
    farmer_token = _register_and_token(client, email="f2@govilink.lk", role="farmer")

    fac_res = client.post(
        "/api/v1/storage/facilities",
        headers={"Authorization": f"Bearer {operator_token}"},
        json={
            "name": "Dambulla Cold Vault",
            "district": "Matale",
            "address": "Main Market Road, Dambulla",
            "temperature_range_c": "2°C - 5°C",
            "total_capacity_kg": 1000,
            "rate_per_kg_day_lkr": 3.0,
        },
    )
    assert fac_res.status_code == 201
    fac_id = fac_res.get_json()["data"]["id"]

    # Farmer reserves 400 kg for 3 days
    book_res = client.post(
        "/api/v1/storage/bookings",
        headers={"Authorization": f"Bearer {farmer_token}"},
        json={
            "facility_id": fac_id,
            "crop_name": "Tomato",
            "quantity_kg": 400,
            "duration_days": 3,
            "start_date": (date.today() + timedelta(days=1)).isoformat(),
        },
    )
    assert book_res.status_code == 201
    booking_id = book_res.get_json()["data"]["id"]
    assert book_res.get_json()["data"]["total_cost_lkr"] == 3600.0

    facilities = client.get("/api/v1/storage/facilities").get_json()["data"]
    assert facilities[0]["available_capacity_kg"] == 600.0

    # Cancel booking restores capacity
    cancel_book = client.patch(
        f"/api/v1/storage/bookings/{booking_id}/status",
        headers={"Authorization": f"Bearer {farmer_token}"},
        json={"status": "cancelled"},
    )
    assert cancel_book.status_code == 200
    facilities_after = client.get("/api/v1/storage/facilities").get_json()["data"]
    assert facilities_after[0]["available_capacity_kg"] == 1000.0

    # Spoilage simulation endpoint
    sim_res = client.post(
        "/api/v1/market/simulate-profit",
        json={
            "crop_name": "Tomato",
            "quantity_kg": 1000,
            "holding_days": 5,
            "use_cold_storage": True,
            "storage_rate_per_kg_day_lkr": 3.0,
            "farm_gate_cost_per_kg_lkr": 90.0,
        },
    )
    assert sim_res.status_code == 200
    sim_data = sim_res.get_json()["data"]
    assert sim_data["recommended_centre"]["saved_kg_vs_ambient"] > 0


def test_agri_agent_tool_calling_and_validation(client):
    cap_res = client.get("/api/v1/agent/capabilities")
    assert cap_res.status_code == 200
    assert cap_res.get_json()["data"]["agent_name"] == "GoviMind AI"

    # Empty message rejected by AgentValidator
    bad_res = client.post("/api/v1/agent/chat", json={"message": "   "})
    assert bad_res.status_code == 422

    # Valid agent simulation query triggers local DB tools
    chat_res = client.post(
        "/api/v1/agent/chat",
        json={
            "message": "Simulate 800kg Tomato for 4 days with cold storage",
            "history": [],
        },
    )
    assert chat_res.status_code == 200
    payload = chat_res.get_json()["data"]
    assert payload["engine"] == "local-agent"
    assert any(tc["tool"] == "simulate_spoilage_profit" for tc in payload["tool_calls"])
    assert "Dambulla" in payload["reply"] or "LKR" in payload["reply"]

