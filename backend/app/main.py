from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.session import get_db
from app.modules.auth.router import router as auth_router
from app.modules.organizations.router import router as organizations_router
from app.modules.tickets.router import router as tickets_router
from app.modules.approvals.router import router as approvals_router
from app.modules.notifications.router import router as notifications_router

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(organizations_router)
app.include_router(tickets_router)
app.include_router(approvals_router)
app.include_router(notifications_router)


@app.get("/api/health", tags=["System"])
@app.get("/api/v1/health", tags=["System"])
async def health_check(db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    await db.execute(text("SELECT 1"))

    redis_client = Redis.from_url(settings.redis_url)
    try:
        await redis_client.ping()
    finally:
        await redis_client.aclose()

    return {
        "status": "ok",
        "app": settings.app_name,
        "database": "connected",
        "redis": "connected",
        "whatsapp_mode": "enabled" if settings.whatsapp_enabled else "sandbox_disabled",
    }
