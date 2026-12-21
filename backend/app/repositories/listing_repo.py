"""Harvest Listing repository encapsulating filterable marketplace queries."""

from __future__ import annotations

from sqlalchemy import desc

from app.extensions import db
from app.models.listing import HarvestListing
from app.repositories.base import BaseRepository


class ListingRepository(BaseRepository[HarvestListing]):
    def __init__(self) -> None:
        super().__init__(HarvestListing)

    def list_filtered(
        self,
        *,
        crop: str | None = None,
        district: str | None = None,
        category: str | None = None,
        grade: str | None = None,
        status: str | None = None,
        centre_id: int | None = None,
        farmer_id: int | None = None,
        max_price: float | None = None,
    ) -> list[HarvestListing]:
        stmt = db.select(HarvestListing)
        if crop:
            stmt = stmt.where(HarvestListing.crop_name.ilike(f"%{crop.strip()}%"))
        if district:
            stmt = stmt.where(HarvestListing.district == district.strip())
        if category:
            stmt = stmt.where(HarvestListing.category == category.strip())
        if grade:
            stmt = stmt.where(HarvestListing.grade == grade.strip())
        if status:
            stmt = stmt.where(HarvestListing.status == status.strip())
        if centre_id is not None:
            stmt = stmt.where(HarvestListing.centre_id == centre_id)
        if farmer_id is not None:
            stmt = stmt.where(HarvestListing.farmer_id == farmer_id)
        if max_price is not None:
            stmt = stmt.where(HarvestListing.price_per_kg_lkr <= max_price)
        stmt = stmt.order_by(desc(HarvestListing.created_at), desc(HarvestListing.id))
        return list(db.session.execute(stmt).scalars().all())
