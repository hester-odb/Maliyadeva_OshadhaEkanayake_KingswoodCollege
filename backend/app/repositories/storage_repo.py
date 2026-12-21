"""Cold-storage facility & booking repositories."""

from __future__ import annotations

from sqlalchemy import desc

from app.extensions import db
from app.models.storage import ColdStorageFacility, StorageBooking
from app.repositories.base import BaseRepository


class ColdStorageRepository(BaseRepository[ColdStorageFacility]):
    def __init__(self) -> None:
        super().__init__(ColdStorageFacility)

    def list_filtered(
        self,
        *,
        district: str | None = None,
        min_available_kg: float | None = None,
        operator_id: int | None = None,
        only_active: bool = True,
    ) -> list[ColdStorageFacility]:
        stmt = db.select(ColdStorageFacility)
        if only_active:
            stmt = stmt.where(ColdStorageFacility.is_active.is_(True))
        if district:
            stmt = stmt.where(ColdStorageFacility.district == district.strip())
        if min_available_kg is not None:
            stmt = stmt.where(ColdStorageFacility.available_capacity_kg >= min_available_kg)
        if operator_id is not None:
            stmt = stmt.where(ColdStorageFacility.operator_id == operator_id)
        stmt = stmt.order_by(desc(ColdStorageFacility.available_capacity_kg))
        return list(db.session.execute(stmt).scalars().all())


class StorageBookingRepository(BaseRepository[StorageBooking]):
    def __init__(self) -> None:
        super().__init__(StorageBooking)

    def list_for_farmer(self, farmer_id: int) -> list[StorageBooking]:
        stmt = (
            db.select(StorageBooking)
            .where(StorageBooking.farmer_id == farmer_id)
            .order_by(desc(StorageBooking.created_at), desc(StorageBooking.id))
        )
        return list(db.session.execute(stmt).scalars().all())

    def list_for_operator(self, operator_id: int) -> list[StorageBooking]:
        stmt = (
            db.select(StorageBooking)
            .join(ColdStorageFacility)
            .where(ColdStorageFacility.operator_id == operator_id)
            .order_by(desc(StorageBooking.created_at), desc(StorageBooking.id))
        )
        return list(db.session.execute(stmt).scalars().all())
