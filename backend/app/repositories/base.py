"""Generic BaseRepository encapsulating SQLAlchemy session and query primitives."""

from __future__ import annotations

from typing import Generic, TypeVar

from app.exceptions import NotFoundError
from app.extensions import db

ModelT = TypeVar("ModelT", bound=db.Model)


class BaseRepository(Generic[ModelT]):
    """Encapsulates persistence operations for a single SQLAlchemy model."""

    model: type[ModelT]

    def __init__(self, model: type[ModelT]) -> None:
        self.model = model

    def get_by_id(self, entity_id: int) -> ModelT | None:
        return db.session.get(self.model, entity_id)

    def get_or_404(self, entity_id: int, label: str = "Record") -> ModelT:
        entity = self.get_by_id(entity_id)
        if entity is None:
            raise NotFoundError(f"{label} #{entity_id} was not found.")
        return entity

    def list_all(self) -> list[ModelT]:
        return list(db.session.execute(db.select(self.model)).scalars().all())

    def add(self, entity: ModelT) -> ModelT:
        db.session.add(entity)
        return entity

    def delete(self, entity: ModelT) -> None:
        db.session.delete(entity)

    def commit(self) -> None:
        db.session.commit()

    def rollback(self) -> None:
        db.session.rollback()
