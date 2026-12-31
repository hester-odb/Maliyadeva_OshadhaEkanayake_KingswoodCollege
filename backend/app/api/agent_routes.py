"""AI Agent API routes."""

from __future__ import annotations

from flask import Blueprint, request

from app.api.response import ResponseFormatter, get_container
from app.exceptions import AuthenticationError
from app.models.user import User
from app.validators import AgentValidator


agent_bp = Blueprint("agent", __name__, url_prefix="/agent")


def _resolve_optional_actor() -> User | None:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.removeprefix("Bearer ").strip()
    if not token:
        return None
    try:
        return get_container().auth.authenticate_token(token)
    except AuthenticationError:
        return None


@agent_bp.get("/capabilities")
def get_agent_capabilities():
    return ResponseFormatter.ok(get_container().agent.get_capabilities())


@agent_bp.post("/chat")
def chat_with_agent():
    validated = AgentValidator.validate_chat(request.get_json(silent=True))
    actor = _resolve_optional_actor()
    reply = get_container().agent.chat(
        message=validated["message"],
        history=validated["history"],
        actor=actor,
    )
    return ResponseFormatter.ok(reply)
