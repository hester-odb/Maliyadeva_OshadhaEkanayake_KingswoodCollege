"""Authentication & registration payload validators."""

from __future__ import annotations

import re
from typing import Any

from app.domain_constants import UserRole
from app.exceptions import ValidationError
from app.validators.base import BaseValidator


MOCK_SL_PHONE_PATTERN = re.compile(r"^0\d{2}-?\d{7}$")


class AuthValidator(BaseValidator):
    ALLOWED_ROLES: tuple[str, ...] = (
        UserRole.FARMER.value,
        UserRole.BUYER.value,
        UserRole.STORAGE_OPERATOR.value,
    )

    @classmethod
    def validate_register(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        full_name = cls.require_str(data, "full_name", min_len=2, max_len=120)
        email = cls.require_email(data, "email")
        password = cls.require_str(data, "password", min_len=8, max_len=128)
        role = cls.require_choice(data, "role", cls.ALLOWED_ROLES)
        district = cls.require_district(data, "district")
        phone_mock = cls.optional_str(data, "phone_mock", max_len=32, default="070-0000000")
        if phone_mock and not MOCK_SL_PHONE_PATTERN.match(phone_mock):
            raise ValidationError(
                "Phone number must match Sri Lankan format (e.g., 077-1234567).",
                details={"field": "phone_mock"},
            )
        return {
            "full_name": full_name,
            "email": email,
            "password": password,
            "role": role,
            "district": district,
            "phone_mock": phone_mock or "070-0000000",
        }

    @classmethod
    def validate_login(cls, payload: Any) -> dict[str, str]:
        data = cls.require_dict(payload)
        email = cls.require_email(data, "email")
        password = cls.require_str(data, "password", min_len=1, max_len=128)
        return {"email": email, "password": password}
