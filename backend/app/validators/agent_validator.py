"""AI Agent chat payload validator."""

from __future__ import annotations

from typing import Any

from app.exceptions import ValidationError
from app.validators.base import BaseValidator


class AgentValidator(BaseValidator):
    @classmethod
    def validate_chat(cls, payload: Any) -> dict[str, Any]:
        data = cls.require_dict(payload)
        message = cls.require_str(data, "message", min_len=1, max_len=1000)

        raw_history = data.get("history", [])
        if raw_history is None:
            raw_history = []
        if not isinstance(raw_history, list):
            raise ValidationError(
                "Field 'history' must be a list of chat turns.",
                details={"field": "history"},
            )

        clean_history: list[dict[str, str]] = []
        for item in raw_history[-8:]:
            if not isinstance(item, dict):
                continue
            role = item.get("role")
            content = item.get("content")
            if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
                clean_history.append({"role": role, "content": content.strip()[:800]})

        return {
            "message": message,
            "history": clean_history,
        }
