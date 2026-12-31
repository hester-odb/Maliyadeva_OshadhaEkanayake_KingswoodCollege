"""Application configuration encapsulated in immutable/structured classes."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class AppConfig:
    """Encapsulates runtime configuration loaded from environment variables."""

    def __init__(self, testing: bool = False, database_uri: str | None = None) -> None:
        self.TESTING: bool = testing
        self.ENV: str = os.getenv("FLASK_ENV", "development")
        self.DEBUG: bool = os.getenv("FLASK_DEBUG", "0") == "1"
        self.SECRET_KEY: str = os.getenv(
            "SECRET_KEY", "dev-only-change-in-production-govilink-2026"
        )
        self.TOKEN_MAX_AGE_SECONDS: int = int(
            os.getenv("TOKEN_MAX_AGE_SECONDS", "86400")
        )
        self.HOST: str = os.getenv("BACKEND_HOST", "127.0.0.1")
        self.PORT: int = int(os.getenv("BACKEND_PORT", "5000"))

        raw_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5000,http://127.0.0.1:5000,null",
        )
        self.CORS_ORIGINS: list[str] = [
            origin.strip() for origin in raw_origins.split(",") if origin.strip()
        ]

        if testing:
            self.SQLALCHEMY_DATABASE_URI: str = database_uri or "sqlite:///:memory:"
        else:
            self.SQLALCHEMY_DATABASE_URI = database_uri or os.getenv(
                "DATABASE_URL", "sqlite:///govilink.db"
            )

        self.SQLALCHEMY_TRACK_MODIFICATIONS: bool = False
        self.JSON_SORT_KEYS: bool = False
        self.GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
