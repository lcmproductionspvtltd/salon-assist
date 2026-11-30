"""Central place for settings. Everything comes from environment variables
so the same code runs on a laptop and on Render without edits."""
import os
from zoneinfo import ZoneInfo


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "postgresql+psycopg://postgres:postgres@localhost:5432/salon_assist")
    # Render (and Heroku-style hosts) hand out "postgres://" or "postgresql://".
    # SQLAlchemy needs the driver spelled out to pick psycopg v3.
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Settings:
    DATABASE_URL: str = _database_url()
    # Postgres schema for this app's tables; empty = default "public".
    DB_SCHEMA: str = "".join(c for c in os.getenv("DB_SCHEMA", "") if c.isalnum() or c == "_")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "change-me-in-production-please")
    TOKEN_TTL_HOURS: int = int(os.getenv("TOKEN_TTL_HOURS", "72"))

    # Comma separated list. Any *.onrender.com origin is also allowed (see main.py).
    CORS_ORIGINS: list[str] = [
        o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()
    ]

    # When true the OTP is returned in the API response, because there is no SMS provider wired up.
    DEMO_MODE: bool = os.getenv("DEMO_MODE", "true").lower() == "true"

    # Business timezone: prices are AED, so opening hours are evaluated in Dubai time.
    TIMEZONE = ZoneInfo(os.getenv("BUSINESS_TZ", "Asia/Dubai"))

    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_IMAGE_MODEL: str = os.getenv("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")

    SLOT_STEP_MINUTES: int = 30


settings = Settings()
