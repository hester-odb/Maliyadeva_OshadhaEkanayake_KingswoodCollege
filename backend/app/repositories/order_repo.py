"""Purchase Order repository encapsulating buyer & farmer order views."""

from __future__ import annotations

from sqlalchemy import desc

from app.extensions import db
from app.models.listing import HarvestListing
from app.models.order import PurchaseOrder
from app.repositories.base import BaseRepository


class OrderRepository(BaseRepository[PurchaseOrder]):
    def __init__(self) -> None:
        super().__init__(PurchaseOrder)

    def list_for_buyer(self, buyer_id: int) -> list[PurchaseOrder]:
        stmt = (
            db.select(PurchaseOrder)
            .where(PurchaseOrder.buyer_id == buyer_id)
            .order_by(desc(PurchaseOrder.created_at), desc(PurchaseOrder.id))
        )
        return list(db.session.execute(stmt).scalars().all())

    def list_for_farmer(self, farmer_id: int) -> list[PurchaseOrder]:
        stmt = (
            db.select(PurchaseOrder)
            .join(HarvestListing)
            .where(HarvestListing.farmer_id == farmer_id)
            .order_by(desc(PurchaseOrder.created_at), desc(PurchaseOrder.id))
        )
        return list(db.session.execute(stmt).scalars().all())
