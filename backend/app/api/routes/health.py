"""Health and capability endpoints."""

from fastapi import APIRouter
from app.core.config import get_settings

router = APIRouter(tags=["System"])


@router.get(
    "/health",
    summary="Service health check",
    description="Returns API health status, environment mode, and whether an external LLM key is configured on the server.",
)
async def health_check():
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "llm_configured": bool(settings.LLM_API_KEY),
        "probe_demo_mode_allowed": settings.PROBE_ALLOW_DEMO_MODE,
    }
