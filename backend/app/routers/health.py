"""
Health check endpoint — used by Railway/load balancers for liveness probes.
"""

from datetime import datetime, timezone
from fastapi import APIRouter

from app.config import settings
from app.schemas.common import HealthCheckResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthCheckResponse,
    summary="Health check",
    description="Returns app status and environment. Used by deployment platforms.",
)
async def health_check() -> HealthCheckResponse:
    return HealthCheckResponse(
        status="healthy",
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
    )
