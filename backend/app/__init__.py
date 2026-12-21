"""Flask application factory encapsulating configuration, extensions, blueprints, and error handlers."""

from __future__ import annotations

from pathlib import Path
from flask import Flask, abort, jsonify, send_from_directory
from werkzeug.exceptions import HTTPException

from app.api import create_api_blueprint
from app.config import AppConfig
from app.container import ServiceContainer
from app.exceptions import AppError
from app.extensions import cors, db
import app.models  # noqa: F401 - register ORM metadata


def create_app(config: AppConfig | None = None) -> Flask:
    app_config = config or AppConfig()

    app = Flask(__name__)
    app.config.from_object(app_config)

    db.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app_config.CORS_ORIGINS}},
        supports_credentials=False,
    )

    app.extensions["container"] = ServiceContainer.build(app_config)
    app.register_blueprint(create_api_blueprint())
    _register_frontend_routes(app)

    _register_error_handlers(app)

    with app.app_context():
        db.create_all()

    return app


def _register_frontend_routes(app: Flask) -> None:
    """Serve built frontend static assets when running the backend standalone."""
    project_root = Path(__file__).resolve().parent.parent.parent
    dist_dir = project_root / "frontend" / "dist"
    frontend_dir = project_root / "frontend"

    def _resolve_root() -> Path:
        return dist_dir if (dist_dir / "index.html").is_file() else frontend_dir

    @app.get("/")
    def serve_index():
        root = _resolve_root()
        if not (root / "index.html").is_file():
            abort(404)
        return send_from_directory(root, "index.html")

    @app.get("/<path:asset_path>")
    def serve_static_asset(asset_path: str):
        if asset_path.startswith("api/"):
            abort(404)
        root = _resolve_root()
        candidate = (root / asset_path).resolve()
        if candidate.is_file() and str(candidate).startswith(str(root.resolve())):
            return send_from_directory(root, asset_path)
        if (root / "index.html").is_file():
            return send_from_directory(root, "index.html")
        abort(404)


def _register_error_handlers(app: Flask) -> None:
    @app.errorhandler(AppError)
    def handle_app_error(err: AppError):
        return jsonify(err.to_payload()), err.status_code

    @app.errorhandler(HTTPException)
    def handle_http_exception(err: HTTPException):
        return (
            jsonify(
                {
                    "success": False,
                    "error": {
                        "code": "HTTP_ERROR",
                        "message": err.description or "HTTP error occurred.",
                    },
                }
            ),
            err.code or 500,
        )

    @app.errorhandler(Exception)
    def handle_unexpected_error(err: Exception):
        db.session.rollback()
        app.logger.exception("Unhandled server exception: %s", err)
        return (
            jsonify(
                {
                    "success": False,
                    "error": {
                        "code": "INTERNAL_SERVER_ERROR",
                        "message": "An unexpected server error occurred.",
                    },
                }
            ),
            500,
        )
