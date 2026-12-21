"""Base validator helpers encapsulating strict server-side input sanitization."""

from __future__ import annotations

import re
from datetime import date
from typing import Any

from app.domain_constants import SRI_LANKA_DISTRICTS
from app.exceptions import ValidationError


EMAIL_PATTERN = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")


class BaseValidator:
    """Reusable strict parsing & validation primitives."""

    @staticmethod
    def require_dict(payload: Any) -> dict[str, Any]:
        if not isinstance(payload, dict):
            raise ValidationError("Request body must be a valid JSON object.")
        return payload

    @staticmethod
    def require_str(
        data: dict[str, Any],
        field: str,
        *,
        min_len: int = 1,
        max_len: int = 200,
    ) -> str:
        raw = data.get(field)
        if not isinstance(raw, str):
            raise ValidationError(
                f"Field '{field}' must be a text string.",
                details={"field": field},
            )
        cleaned = raw.strip()
        if len(cleaned) < min_len or len(cleaned) > max_len:
            raise ValidationError(
                f"Field '{field}' must be between {min_len} and {max_len} characters.",
                details={"field": field},
            )
        return cleaned

    @staticmethod
    def optional_str(
        data: dict[str, Any],
        field: str,
        *,
        max_len: int = 500,
        default: str = "",
    ) -> str:
        raw = data.get(field)
        if raw is None:
            return default
        if not isinstance(raw, str):
            raise ValidationError(
                f"Field '{field}' must be text.",
                details={"field": field},
            )
        cleaned = raw.strip()
        if len(cleaned) > max_len:
            raise ValidationError(
                f"Field '{field}' cannot exceed {max_len} characters.",
                details={"field": field},
            )
        return cleaned

    @staticmethod
    def require_float(
        data: dict[str, Any],
        field: str,
        *,
        min_val: float = 0.01,
        max_val: float = 1_000_000.0,
    ) -> float:
        raw = data.get(field)
        if isinstance(raw, bool) or raw is None:
            raise ValidationError(
                f"Field '{field}' must be a number.",
                details={"field": field},
            )
        try:
            value = float(raw)
        except (TypeError, ValueError) as exc:
            raise ValidationError(
                f"Field '{field}' must be a valid number.",
                details={"field": field},
            ) from exc
        if value < min_val or value > max_val:
            raise ValidationError(
                f"Field '{field}' must be between {min_val} and {max_val}.",
                details={"field": field},
            )
        return round(value, 2)

    @staticmethod
    def require_int(
        data: dict[str, Any],
        field: str,
        *,
        min_val: int = 1,
        max_val: int = 3650,
    ) -> int:
        raw = data.get(field)
        if isinstance(raw, bool) or raw is None:
            raise ValidationError(
                f"Field '{field}' must be an integer.",
                details={"field": field},
            )
        try:
            value = int(raw)
        except (TypeError, ValueError) as exc:
            raise ValidationError(
                f"Field '{field}' must be an integer.",
                details={"field": field},
            ) from exc
        if value < min_val or value > max_val:
            raise ValidationError(
                f"Field '{field}' must be between {min_val} and {max_val}.",
                details={"field": field},
            )
        return value

    @staticmethod
    def require_choice(data: dict[str, Any], field: str, choices: tuple[str, ...]) -> str:
        value = BaseValidator.require_str(data, field, min_len=1, max_len=100)
        if value not in choices:
            raise ValidationError(
                f"Field '{field}' must be one of: {', '.join(choices)}.",
                details={"field": field},
            )
        return value

    @staticmethod
    def require_district(data: dict[str, Any], field: str = "district") -> str:
        return BaseValidator.require_choice(data, field, SRI_LANKA_DISTRICTS)

    @staticmethod
    def require_iso_date(data: dict[str, Any], field: str) -> date:
        raw = BaseValidator.require_str(data, field, min_len=10, max_len=10)
        try:
            return date.fromisoformat(raw)
        except ValueError as exc:
            raise ValidationError(
                f"Field '{field}' must be a valid YYYY-MM-DD date.",
                details={"field": field},
            ) from exc

    @staticmethod
    def require_email(data: dict[str, Any], field: str = "email") -> str:
        email = BaseValidator.require_str(data, field, min_len=5, max_len=160).lower()
        if not EMAIL_PATTERN.match(email):
            raise ValidationError(
                "Please provide a valid email address.",
                details={"field": field},
            )
        return email
