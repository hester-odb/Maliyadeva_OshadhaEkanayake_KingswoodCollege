"""Market repository encapsulating Economic Centre and MarketPrice queries."""

from __future__ import annotations

from datetime import date

from sqlalchemy import desc

from app.extensions import db
from app.models.market import EconomicCentre, MarketPrice
from app.repositories.base import BaseRepository


class EconomicCentreRepository(BaseRepository[EconomicCentre]):
    def __init__(self) -> None:
        super().__init__(EconomicCentre)

    def list_ordered(self) -> list[EconomicCentre]:
        stmt = db.select(EconomicCentre).order_by(EconomicCentre.name.asc())
        return list(db.session.execute(stmt).scalars().all())

    def get_by_name(self, name: str) -> EconomicCentre | None:
        stmt = db.select(EconomicCentre).where(EconomicCentre.name == name)
        return db.session.execute(stmt).scalar_one_or_none()


class MarketPriceRepository(BaseRepository[MarketPrice]):
    def __init__(self) -> None:
        super().__init__(MarketPrice)

    def list_filtered(
        self,
        *,
        crop_name: str | None = None,
        centre_id: int | None = None,
        category: str | None = None,
    ) -> list[MarketPrice]:
        stmt = db.select(MarketPrice).join(EconomicCentre)
        if crop_name:
            stmt = stmt.where(MarketPrice.crop_name.ilike(f"%{crop_name.strip()}%"))
        if centre_id is not None:
            stmt = stmt.where(MarketPrice.centre_id == centre_id)
        if category:
            stmt = stmt.where(MarketPrice.category == category.strip())
        stmt = stmt.order_by(
            desc(MarketPrice.recorded_date),
            MarketPrice.crop_name.asc(),
            EconomicCentre.name.asc(),
        )
        return list(db.session.execute(stmt).scalars().all())

    def list_distinct_crops(self) -> list[str]:
        stmt = db.select(MarketPrice.crop_name).distinct().order_by(MarketPrice.crop_name.asc())
        return list(db.session.execute(stmt).scalars().all())

    def find_for_crop_and_date(
        self, crop_name: str, target_date: date | None = None
    ) -> list[MarketPrice]:
        stmt = db.select(MarketPrice).where(MarketPrice.crop_name == crop_name)
        if target_date is not None:
            stmt = stmt.where(MarketPrice.recorded_date == target_date)
        stmt = stmt.order_by(desc(MarketPrice.avg_price_lkr))
        return list(db.session.execute(stmt).scalars().all())
