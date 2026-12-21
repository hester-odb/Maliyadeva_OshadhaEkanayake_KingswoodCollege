"""Single source of truth for Sri Lankan agricultural domain constants."""

from __future__ import annotations

from enum import StrEnum


class UserRole(StrEnum):
    FARMER = "farmer"
    BUYER = "buyer"
    STORAGE_OPERATOR = "storage_operator"


class CropGrade(StrEnum):
    GRADE_A = "A"
    GRADE_B = "B"
    GRADE_C = "C"


class ListingStatus(StrEnum):
    ACTIVE = "active"
    RESERVED = "reserved"
    SOLD_OUT = "sold_out"
    ARCHIVED = "archived"


class OrderStatus(StrEnum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    IN_TRANSIT = "in_transit"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class BookingStatus(StrEnum):
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


SRI_LANKA_DISTRICTS: tuple[str, ...] = (
    "Ampara",
    "Anuradhapura",
    "Badulla",
    "Batticaloa",
    "Colombo",
    "Galle",
    "Gampaha",
    "Hambantota",
    "Jaffna",
    "Kalutara",
    "Kandy",
    "Kegalle",
    "Kilinochchi",
    "Kurunegala",
    "Mannar",
    "Matale",
    "Matara",
    "Monaragala",
    "Mullaitivu",
    "Nuwara Eliya",
    "Polonnaruwa",
    "Puttalam",
    "Ratnapura",
    "Trincomalee",
    "Vavuniya",
)

CROP_CATEGORIES: tuple[str, ...] = (
    "Upcountry Vegetables",
    "Lowcountry Vegetables",
    "Fruits",
    "Grains & Pulses",
    "Spices",
    "Root & Tuber Crops",
)

# Typical daily ambient spoilage rates (%) when unrefrigerated in tropical conditions
DEFAULT_SPOILAGE_RATES: dict[str, float] = {
    "Tomato": 0.14,
    "Carrot": 0.06,
    "Cabbage": 0.08,
    "Potato": 0.02,
    "Red Onion": 0.015,
    "Big Onion": 0.02,
    "Green Chilli": 0.10,
    "Brinjal": 0.09,
    "Leeks": 0.07,
    "Pumpkin": 0.025,
    "Banana (Ambul)": 0.11,
    "Papaya": 0.13,
    "Pineapple": 0.09,
    "Mango (Karthakolomban)": 0.12,
    "Paddy (Nadu)": 0.005,
}
