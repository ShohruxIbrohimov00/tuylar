import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app import worker  # noqa: F401  — fon vazifalarini ro'yxatdan o'tkazadi
from app.core.config import settings
from app.core.db import engine
from app.core.errors import register_error_handlers
from app.core.kv import close_store, get_store, init_store
from app.core.tasks import close_tasks, init_tasks
from app.modules.admin.router import router as admin_router
from app.modules.auth.router import router as auth_router
from app.modules.bookings.router import router as bookings_router
from app.modules.budget.router import router as budget_router
from app.modules.guests.router import router as guests_router
from app.modules.invitations.router import public_router as public_invitations_router
from app.modules.invitations.router import router as invitations_router
from app.modules.media.router import router as media_router
from app.modules.notifications.router import router as notifications_router
from app.modules.reference.router import router as reference_router
from app.modules.tasks.router import router as tasks_router
from app.modules.telegram.router import router as telegram_router
from app.modules.users.router import router as users_router
from app.modules.vendors.engagement_router import router as vendors_engagement_router
from app.modules.vendors.router import me_router as vendors_me_router
from app.modules.vendors.router import public_router as vendors_public_router
from app.modules.wedding_vendors.router import router as wedding_vendors_router
from app.modules.weddings.router import router as weddings_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_store()
    await init_tasks()
    yield
    await close_tasks()
    await close_store()
    await engine.dispose()


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description="Tuylar.uz — to'yni rejalashtirish platformasi API",
        lifespan=lifespan,
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None,
        openapi_url=f"{API_PREFIX}/openapi.json",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept-Language"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    register_error_handlers(app)

    for router in (auth_router, users_router, notifications_router, reference_router, media_router,
                   weddings_router, budget_router, tasks_router, guests_router,
                   invitations_router, public_invitations_router, vendors_me_router, vendors_public_router,
                   vendors_engagement_router, admin_router, wedding_vendors_router, bookings_router, telegram_router):
        app.include_router(router, prefix=API_PREFIX)

    if settings.STORAGE_BACKEND == "local":
        settings.STORAGE_LOCAL_DIR.mkdir(parents=True, exist_ok=True)
        app.mount("/files", StaticFiles(directory=settings.STORAGE_LOCAL_DIR), name="files")

    @app.get("/health", tags=["System"])
    async def health():
        return {"status": "ok"}

    @app.get("/ready", tags=["System"])
    async def ready():
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        await get_store().incr("ready:ping", 5)
        return {"status": "ready"}

    return app


app = create_app()
