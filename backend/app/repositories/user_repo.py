"""User repository encapsulating user persistence queries."""

from __future__ import annotations

from app.extensions import db
from app.models.user import User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    def __init__(self) -> None:
        super().__init__(User)

    def get_by_email(self, email: str) -> User | None:
        stmt = db.select(User).where(User.email == email.strip().lower())
        return db.session.execute(stmt).scalar_one_or_none()
