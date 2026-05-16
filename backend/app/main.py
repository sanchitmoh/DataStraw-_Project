"""
FastAPI application factory — assembles all layers.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.database import init_db, dispose_engine
from app.middleware.security_headers import SecurityHeadersMiddleware
from app.middleware.request_id import RequestIDMiddleware
from app.middleware.error_handler import global_exception_handler, http_exception_handler
from app.routers.tickets import router as tickets_router, limiter
from app.routers.health import router as health_router

# ─── Logging ──────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO if settings.ENVIRONMENT == "production" else logging.DEBUG,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)


# ─── Lifespan ─────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info(f"Starting Support CRM API [{settings.ENVIRONMENT}]")
    try:
        await init_db()
        logger.info("Database initialized")
    except Exception as e:
        # Allow app to start even if DB is unavailable (e.g., tests use override)
        logger.warning(f"Database init skipped: {e}")
    yield
    try:
        await dispose_engine()
    except Exception:
        pass
    logger.info("Shutdown complete")


# ─── App Factory ──────────────────────────────────────────────────

def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(
        title="Support CRM API",
        description=(
            "A production-grade customer support ticketing system. "
            "Features: ticket CRUD, search, filtering, pagination, "
            "notes, audit trails, and dashboard statistics."
        ),
        version="1.0.0",
        lifespan=lifespan,
        docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
        redoc_url="/redoc" if settings.ENVIRONMENT != "production" else None,
    )

    # ── Rate limiter state ──
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    # ── Middleware (order matters: last added = first executed) ──
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    # ── Global error handlers (ARCH-1: consistent error envelope) ──
    app.add_exception_handler(Exception, global_exception_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)

    # ── Routers ──
    app.include_router(tickets_router)
    app.include_router(health_router)

    return app


# Module-level app instance — used by uvicorn
app = create_app()
