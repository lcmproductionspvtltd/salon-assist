from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings

# Optional: keep all tables in their own Postgres schema, so this app can share a
# database with another app without table-name clashes (e.g. DB_SCHEMA=salon_assist).
_connect_args = {}
if settings.DB_SCHEMA and settings.DATABASE_URL.startswith("postgresql"):
    _connect_args["options"] = f"-csearch_path={settings.DB_SCHEMA}"

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, future=True, connect_args=_connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def ensure_schema() -> None:
    """Create the app's schema (if one is configured) before creating tables."""
    if settings.DB_SCHEMA and settings.DATABASE_URL.startswith("postgresql"):
        with engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{settings.DB_SCHEMA}"'))


def get_db():
    """FastAPI dependency: one session per request, always closed."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
