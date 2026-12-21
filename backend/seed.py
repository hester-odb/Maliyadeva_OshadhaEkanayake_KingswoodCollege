"""Idempotent database seeder with realistic Sri Lankan mock agricultural data."""

from __future__ import annotations

from datetime import date, timedelta

from app import create_app
from app.config import AppConfig
from app.domain_constants import (
    BookingStatus,
    DEFAULT_SPOILAGE_RATES,
    ListingStatus,
    OrderStatus,
    UserRole,
)
from app.extensions import db
from app.models import (
    ColdStorageFacility,
    EconomicCentre,
    HarvestListing,
    MarketPrice,
    PurchaseOrder,
    StorageBooking,
    User,
)


def seed_database() -> None:
    app = create_app(AppConfig())
    with app.app_context():
        if db.session.query(EconomicCentre).count() > 0:
            print("Database already seeded. Skipping duplicate seed.")
            return

        # 1. Mock Demo Users (strictly fictional demo identities)
        farmer_dambulla = User(
            full_name="Sunil Bandara (Demo Farmer)",
            email="farmer.demo@govilink.lk",
            role=UserRole.FARMER.value,
            district="Matale",
            phone_mock="070-0001101",
        )
        farmer_dambulla.set_password("DemoPass123!")

        farmer_nuwara = User(
            full_name="Kamala Perera (Upcountry Farmer)",
            email="upcountry.farmer@govilink.lk",
            role=UserRole.FARMER.value,
            district="Nuwara Eliya",
            phone_mock="070-0001102",
        )
        farmer_nuwara.set_password("DemoPass123!")

        buyer_colombo = User(
            full_name="Nimal Jayawardena (Demo Buyer)",
            email="buyer.demo@govilink.lk",
            role=UserRole.BUYER.value,
            district="Colombo",
            phone_mock="070-0002201",
        )
        buyer_colombo.set_password("DemoPass123!")

        operator_hub = User(
            full_name="LankaCool Agro Logistics (Demo Operator)",
            email="storage.demo@govilink.lk",
            role=UserRole.STORAGE_OPERATOR.value,
            district="Matale",
            phone_mock="070-0003301",
        )
        operator_hub.set_password("DemoPass123!")

        db.session.add_all([farmer_dambulla, farmer_nuwara, buyer_colombo, operator_hub])
        db.session.flush()

        # 2. Dedicated Economic Centres (DECs) in Sri Lanka
        centres_data = [
            ("Dambulla Dedicated Economic Centre", "Matale", "Central", "04:00 - 22:00", 8.5),
            ("Peliyagoda Manning Market", "Gampaha", "Western", "03:00 - 20:00", 14.0),
            ("Keppetipola Dedicated Economic Centre", "Badulla", "Uva", "05:00 - 19:00", 10.5),
            ("Thambuttegama Dedicated Economic Centre", "Anuradhapura", "North Central", "05:00 - 20:00", 9.0),
            ("Narahenpita Dedicated Economic Centre", "Colombo", "Western", "06:00 - 21:00", 15.0),
            ("Veyangoda Dedicated Economic Centre", "Gampaha", "Western", "05:00 - 20:00", 12.0),
        ]
        centres: dict[str, EconomicCentre] = {}
        for name, district, province, hours, transport in centres_data:
            c = EconomicCentre(
                name=name,
                district=district,
                province=province,
                operating_hours=hours,
                transport_cost_per_kg_base_lkr=transport,
            )
            db.session.add(c)
            centres[name] = c
        db.session.flush()

        # 3. Daily Wholesale Market Prices across DECs
        today = date.today()
        crop_catalog = [
            ("Tomato", "Upcountry Vegetables", (180, 230, 210, 240, 255, 225)),
            ("Carrot", "Upcountry Vegetables", (290, 340, 265, 325, 360, 330)),
            ("Cabbage", "Upcountry Vegetables", (145, 190, 130, 175, 205, 180)),
            ("Potato", "Root & Tuber Crops", (310, 345, 295, 335, 360, 340)),
            ("Big Onion", "Root & Tuber Crops", (220, 245, 235, 215, 255, 240)),
            ("Red Onion", "Root & Tuber Crops", (390, 430, 415, 380, 445, 420)),
            ("Green Chilli", "Lowcountry Vegetables", (410, 470, 440, 395, 490, 455)),
            ("Brinjal", "Lowcountry Vegetables", (195, 240, 215, 185, 255, 230)),
            ("Pumpkin", "Lowcountry Vegetables", (110, 145, 130, 105, 155, 138)),
            ("Banana (Ambul)", "Fruits", (165, 210, 185, 175, 225, 200)),
            ("Papaya", "Fruits", (140, 185, 165, 135, 195, 175)),
            ("Pineapple", "Fruits", (320, 380, 365, 355, 395, 360)),
        ]
        centre_list = list(centres.values())
        for crop_name, category, avg_prices in crop_catalog:
            spoilage = DEFAULT_SPOILAGE_RATES.get(crop_name, 0.07)
            for centre, avg in zip(centre_list, avg_prices):
                db.session.add(
                    MarketPrice(
                        centre_id=centre.id,
                        crop_name=crop_name,
                        category=category,
                        unit="kg",
                        min_price_lkr=round(avg * 0.88, 2),
                        max_price_lkr=round(avg * 1.12, 2),
                        avg_price_lkr=float(avg),
                        spoilage_rate_per_day=spoilage,
                        recorded_date=today,
                    )
                )

        # 4. Harvest Listings
        listings = [
            HarvestListing(
                farmer_id=farmer_dambulla.id,
                centre_id=centres["Dambulla Dedicated Economic Centre"].id,
                crop_name="Tomato",
                category="Upcountry Vegetables",
                grade="A",
                quantity_kg=1200.0,
                available_kg=950.0,
                price_per_kg_lkr=185.0,
                harvest_date=today - timedelta(days=1),
                shelf_life_days=5,
                district="Matale",
                description="Freshly picked Roma tomatoes packed in ventilated plastic crates near Dambulla.",
                status=ListingStatus.ACTIVE.value,
            ),
            HarvestListing(
                farmer_id=farmer_nuwara.id,
                centre_id=centres["Keppetipola Dedicated Economic Centre"].id,
                crop_name="Carrot",
                category="Upcountry Vegetables",
                grade="A",
                quantity_kg=1800.0,
                available_kg=1800.0,
                price_per_kg_lkr=270.0,
                harvest_date=today,
                shelf_life_days=10,
                district="Nuwara Eliya",
                description="Washed highland carrots from Kandapola farms, sorted for supermarket and wholesale buyers.",
                status=ListingStatus.ACTIVE.value,
            ),
            HarvestListing(
                farmer_id=farmer_nuwara.id,
                centre_id=centres["Keppetipola Dedicated Economic Centre"].id,
                crop_name="Potato",
                category="Root & Tuber Crops",
                grade="A",
                quantity_kg=2500.0,
                available_kg=2500.0,
                price_per_kg_lkr=298.0,
                harvest_date=today - timedelta(days=2),
                shelf_life_days=28,
                district="Nuwara Eliya",
                description="Welimada/Nuwara Eliya Granola potatoes, cured and bagged in 25 kg mesh sacks.",
                status=ListingStatus.ACTIVE.value,
            ),
            HarvestListing(
                farmer_id=farmer_dambulla.id,
                centre_id=centres["Thambuttegama Dedicated Economic Centre"].id,
                crop_name="Big Onion",
                category="Root & Tuber Crops",
                grade="B",
                quantity_kg=3000.0,
                available_kg=3000.0,
                price_per_kg_lkr=215.0,
                harvest_date=today - timedelta(days=3),
                shelf_life_days=35,
                district="Anuradhapura",
                description="Dry-zone cured Big Onions ready for direct wholesale dispatch.",
                status=ListingStatus.ACTIVE.value,
            ),
            HarvestListing(
                farmer_id=farmer_dambulla.id,
                centre_id=centres["Peliyagoda Manning Market"].id,
                crop_name="Green Chilli",
                category="Lowcountry Vegetables",
                grade="A",
                quantity_kg=600.0,
                available_kg=600.0,
                price_per_kg_lkr=415.0,
                harvest_date=today,
                shelf_life_days=6,
                district="Kurunegala",
                description="High-pungency MI-2 green chillies harvested this morning.",
                status=ListingStatus.ACTIVE.value,
            ),
            HarvestListing(
                farmer_id=farmer_dambulla.id,
                centre_id=centres["Narahenpita Dedicated Economic Centre"].id,
                crop_name="Papaya",
                category="Fruits",
                grade="A",
                quantity_kg=900.0,
                available_kg=900.0,
                price_per_kg_lkr=150.0,
                harvest_date=today,
                shelf_life_days=4,
                district="Polonnaruwa",
                description="Red Lady papayas at 30% maturity color break, ideal for Colombo retail chains.",
                status=ListingStatus.ACTIVE.value,
            ),
        ]
        db.session.add_all(listings)
        db.session.flush()

        # 5. Cold-Storage Facilities across Sri Lanka
        facilities = [
            ColdStorageFacility(
                operator_id=operator_hub.id,
                name="Dambulla Agro-Chiller Hub A",
                district="Matale",
                address="Kandy-Jaffna Hwy, Near Dambulla DEC",
                temperature_range_c="2°C - 6°C",
                total_capacity_kg=25000.0,
                available_capacity_kg=23800.0,
                rate_per_kg_day_lkr=3.20,
                is_active=True,
            ),
            ColdStorageFacility(
                operator_id=operator_hub.id,
                name="Nuwara Eliya Highland Cold Vault",
                district="Nuwara Eliya",
                address="Udupussellawa Rd, Kandapola",
                temperature_range_c="1°C - 4°C",
                total_capacity_kg=18000.0,
                available_capacity_kg=14500.0,
                rate_per_kg_day_lkr=2.80,
                is_active=True,
            ),
            ColdStorageFacility(
                operator_id=operator_hub.id,
                name="Peliyagoda FreshLink Terminal",
                district="Gampaha",
                address="Negombo Rd, Peliyagoda",
                temperature_range_c="4°C - 8°C",
                total_capacity_kg=32000.0,
                available_capacity_kg=27000.0,
                rate_per_kg_day_lkr=4.10,
                is_active=True,
            ),
            ColdStorageFacility(
                operator_id=operator_hub.id,
                name="Thambuttegama Dry-Zone Precooler",
                district="Anuradhapura",
                address="DEC Access Road, Thambuttegama",
                temperature_range_c="6°C - 12°C",
                total_capacity_kg=20000.0,
                available_capacity_kg=16200.0,
                rate_per_kg_day_lkr=2.50,
                is_active=True,
            ),
        ]
        db.session.add_all(facilities)
        db.session.flush()

        # 6. Initial Sample Order & Cold-Storage Booking
        sample_order = PurchaseOrder(
            listing_id=listings[0].id,
            buyer_id=buyer_colombo.id,
            quantity_kg=250.0,
            unit_price_lkr=185.0,
            total_price_lkr=46250.0,
            delivery_district="Colombo",
            notes="Please deliver in ventilated crates before 6:00 AM.",
            status=OrderStatus.ACCEPTED.value,
        )
        sample_booking = StorageBooking(
            facility_id=facilities[0].id,
            farmer_id=farmer_dambulla.id,
            crop_name="Tomato",
            quantity_kg=1200.0,
            duration_days=4,
            start_date=today + timedelta(days=1),
            total_cost_lkr=round(1200.0 * 3.20 * 4, 2),
            status=BookingStatus.CONFIRMED.value,
        )
        db.session.add_all([sample_order, sample_booking])
        db.session.commit()
        print("GoviLink mock database seeded successfully.")


if __name__ == "__main__":
    seed_database()
