"""Route-level authentication and role-based authorization decorators."""

from __future__ import annotations

from functools import wraps
from typing import Callable

from flask import g, request

from app.api.response import get_container
from app.exceptions import AuthenticationError, AuthorizationError


def require_auth(fn: Callable):
    """Verify Bearer token and attach authenticated User to flask.g."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            raise AuthenticationError("Missing or malformed Bearer authorization header.")
        token = auth_header.removeprefix("Bearer ").strip()
        if not token:
            raise AuthenticationError("Authentication token cannot be empty.")
        g.current_user = get_container().auth.authenticate_token(token)
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*allowed_roles: str):
    """Restrict access to users possessing one of the specified roles."""

    def decorator(fn: Callable):
        @wraps(fn)
        @require_auth
        def wrapper(*args, **kwargs):
            user = g.current_user
            if user.role not in allowed_roles:
                raise AuthorizationError(
                    f"Access denied for role '{user.role}'. Required: {', '.join(allowed_roles)}."
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator
