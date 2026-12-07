from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine, ensure_schema, upgrade_schema
from .routers import ai, auth, bookings, catalog, partner, shop
from .seed import localize_images, seed, upgrade_catalog


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_schema()
    Base.metadata.create_all(engine)
    upgrade_schema()
    with SessionLocal() as db:
        seed(db)
        upgrade_catalog(db)
        localize_images(db)
    yield


app = FastAPI(title="Salon Assist API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=r"https://.*\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (auth, catalog, bookings, shop, partner, ai):
    app.include_router(module.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
