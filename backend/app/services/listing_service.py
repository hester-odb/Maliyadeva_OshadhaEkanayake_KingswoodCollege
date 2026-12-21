"""Harvest listing business service encapsulating ownership & inventory rules."""

from __future__ import annotations

from typing import Any

from app.domain_constants import ListingStatus, UserRole
from app.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.models.listing import HarvestListing
from app.models.user import User
from app.repositories.listing_repo import ListingRepository
from app.repositories.market_repo import EconomicCentreRepository


class ListingService:
    """Encapsulates CRUD operations and authorization for farmer harvest listings."""

    def __init__(
        self,
        listing_repo: ListingRepository,
        centre_repo: EconomicCentreRepository,
    ) -> None:
        self._listings = listing_repo
        self._centres = centre_repo

    def list_listings(self, filters: dict[str, Any]) -> list[dict[str, Any]]:
        listings = self._listings.list_filtered(
            crop=filters.get("crop"),
            district=filters.get("district"),
            category=filters.get("category"),
            grade=filters.get("grade"),
            status=filters.get("status"),
            centre_id=filters.get("centre_id"),
            farmer_id=filters.get("farmer_id"),
            max_price=filters.get("max_price"),
        )
        return [item.to_dict() for item in listings]

    def get_listing(self, listing_id: int) -> dict[str, Any]:
        listing = self._listings.get_or_404(listing_id, label="Harvest listing")
        return listing.to_dict()

    def create_listing(self, actor: User, data: dict[str, Any]) -> dict[str, Any]:
        if actor.role != UserRole.FARMER.value:
            raise AuthorizationError("Only registered farmers can publish harvest listings.")

        centre_id = data.get("centre_id")
        if centre_id is not None:
            centre = self._centres.get_by_id(centre_id)
            if centre is None:
                raise NotFoundError(f"Economic Centre #{centre_id} was not found.")

        listing = HarvestListing(
            farmer_id=actor.id,
            centre_id=centre_id,
            crop_name=data["crop_name"],
            category=data["category"],
            grade=data["grade"],
            quantity_kg=data["quantity_kg"],
            available_kg=data["quantity_kg"],
            price_per_kg_lkr=data["price_per_kg_lkr"],
            harvest_date=data["harvest_date"],
            shelf_life_days=data["shelf_life_days"],
            district=data["district"],
            description=data["description"],
            status=ListingStatus.ACTIVE.value,
        )
        self._listings.add(listing)
        self._listings.commit()
        return listing.to_dict()

    def update_listing(
        self, actor: User, listing_id: int, updates: dict[str, Any]
    ) -> dict[str, Any]:
        listing = self._listings.get_or_404(listing_id, label="Harvest listing")
        if listing.farmer_id != actor.id:
            raise AuthorizationError("You can only modify your own harvest listings.")

        if "centre_id" in updates and updates["centre_id"] is not None:
            centre = self._centres.get_by_id(updates["centre_id"])
            if centre is None:
                raise NotFoundError(
                    f"Economic Centre #{updates['centre_id']} was not found."
                )

        if "quantity_kg" in updates:
            committed_kg = round(listing.quantity_kg - listing.available_kg, 2)
            new_total = updates["quantity_kg"]
            if new_total < committed_kg:
                raise ConflictError(
                    f"Total quantity cannot be reduced below already ordered weight ({committed_kg:.1f} kg)."
                )
            listing.quantity_kg = new_total
            listing.available_kg = round(new_total - committed_kg, 2)
            if listing.available_kg == 0:
                listing.status = ListingStatus.SOLD_OUT.value
            elif listing.status == ListingStatus.SOLD_OUT.value:
                listing.status = ListingStatus.ACTIVE.value

        for field in (
            "crop_name",
            "category",
            "grade",
            "price_per_kg_lkr",
            "shelf_life_days",
            "district",
            "description",
            "centre_id",
            "status",
        ):
            if field in updates:
                setattr(listing, field, updates[field])

        self._listings.commit()
        return listing.to_dict()

    def delete_listing(self, actor: User, listing_id: int) -> None:
        listing = self._listings.get_or_404(listing_id, label="Harvest listing")
        if listing.farmer_id != actor.id:
            raise AuthorizationError("You can only delete your own harvest listings.")
        if any(order.status in {"pending", "accepted", "in_transit"} for order in listing.orders):
            raise ConflictError(
                "Cannot delete a listing with active orders. Archive it or complete/cancel orders first."
            )
        self._listings.delete(listing)
        self._listings.commit()
