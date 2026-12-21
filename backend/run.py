"""Application entrypoint for local development execution."""

from __future__ import annotations

from app import create_app
from app.config import AppConfig


config = AppConfig()
app = create_app(config)


if __name__ == "__main__":
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
