"""Standardized JSON response formatting helpers."""

from __future__ import annotations

from typing import Any

from flask import current_app, jsonify

from app.container import ServiceContainer


class ResponseFormatter:
    """Encapsulates consistent REST API response envelopes."""

    @staticmethod
    def ok(data: Any, status_code: int = 200, meta: dict[str, Any] | None = None):
        body: dict[str, Any] = {"success": True, "data": data}
        if meta is not None:
            body["meta"] = meta
        return jsonify(body), status_code

    @staticmethod
    def created(data: Any):
        return ResponseFormatter.ok(data, status_code=201)


def get_container() -> ServiceContainer:
    return current_app.extensions["container"]
