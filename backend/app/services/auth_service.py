"""Authentication & Token Management service encapsulating user identity & security."""

from __future__ import annotations

from typing import Any

from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from app.exceptions import AuthenticationError, ConflictError
from app.models.user import User
from app.repositories.user_repo import UserRepository


class TokenManager:
    """Encapsulates HMAC-signed expiring token generation and verification."""

    _SALT = "govilink-auth-token-v1"

    def __init__(self, secret_key: str, max_age_seconds: int) -> None:
        self._serializer = URLSafeTimedSerializer(secret_key)
        self._max_age_seconds = max_age_seconds

    def issue_token(self, user: User) -> str:
        return self._serializer.dumps(
            {"uid": user.id, "role": user.role},
            salt=self._SALT,
        )

    def verify_token(self, token: str) -> dict[str, Any]:
        try:
            payload = self._serializer.loads(
                token,
                salt=self._SALT,
                max_age=self._max_age_seconds,
            )
            if not isinstance(payload, dict) or "uid" not in payload:
                raise AuthenticationError("Invalid authentication token payload.")
            return payload
        except SignatureExpired as exc:
            raise AuthenticationError("Session token has expired. Please sign in again.") from exc
        except BadSignature as exc:
            raise AuthenticationError("Invalid authentication token.") from exc


class AuthService:
    """Encapsulates user registration, login, and profile retrieval."""

    def __init__(
        self,
        user_repo: UserRepository,
        token_manager: TokenManager,
    ) -> None:
        self._users = user_repo
        self._tokens = token_manager

    def register(self, validated_data: dict[str, Any]) -> dict[str, Any]:
        existing = self._users.get_by_email(validated_data["email"])
        if existing is not None:
            raise ConflictError("An account with this email already exists.")

        user = User(
            full_name=validated_data["full_name"],
            email=validated_data["email"],
            role=validated_data["role"],
            district=validated_data["district"],
            phone_mock=validated_data["phone_mock"],
        )
        user.set_password(validated_data["password"])
        self._users.add(user)
        self._users.commit()

        token = self._tokens.issue_token(user)
        return {
            "token": token,
            "user": user.to_dict(include_private=True),
        }

    def login(self, email: str, password: str) -> dict[str, Any]:
        user = self._users.get_by_email(email)
        if user is None or not user.check_password(password):
            raise AuthenticationError("Invalid email or password.")

        token = self._tokens.issue_token(user)
        return {
            "token": token,
            "user": user.to_dict(include_private=True),
        }

    def authenticate_token(self, token: str) -> User:
        payload = self._tokens.verify_token(token)
        user = self._users.get_by_id(int(payload["uid"]))
        if user is None:
            raise AuthenticationError("User account no longer exists.")
        return user
