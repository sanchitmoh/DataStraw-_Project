"""
Test fixtures — isolated per-test DB + rate limiter reset.
"""

import logging
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import StaticPool, event
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

# Suppress noisy loggers
for name in ("aiosqlite", "sqlalchemy", "app", "httpx"):
    logging.getLogger(name).setLevel(logging.WARNING)

from app.database import Base
from app.models import Ticket, Note, AuditLog  # noqa: F401
from app.dependencies import get_db

# ─── Test engine (single in-memory connection) ───────────────────

_engine = create_async_engine(
    "sqlite+aiosqlite://",
    echo=False,
    poolclass=StaticPool,
    connect_args={"check_same_thread": False},
)


@event.listens_for(_engine.sync_engine, "connect")
def _enable_fk(dbapi_conn, _):
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


_SessionLocal = async_sessionmaker(
    _engine, class_=AsyncSession, expire_on_commit=False
)


async def _override_get_db():
    """Each request gets its own session that auto-commits."""
    async with _SessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


def _build_test_app():
    """
    Build a FastAPI app for tests — no lifespan, no prod DB.
    """
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from slowapi import Limiter, _rate_limit_exceeded_handler
    from slowapi.util import get_remote_address
    from slowapi.errors import RateLimitExceeded
    from app.routers.tickets import router as tickets_router
    from app.routers.health import router as health_router
    from app.middleware.security_headers import SecurityHeadersMiddleware
    from app.middleware.request_id import RequestIDMiddleware
    from app.middleware.error_handler import global_exception_handler

    # Create a fresh limiter with VERY high limits for tests
    test_limiter = Limiter(key_func=get_remote_address, default_limits=["10000/minute"])

    app = FastAPI(title="Test CRM")
    app.state.limiter = test_limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_exception_handler(Exception, global_exception_handler)
    app.include_router(tickets_router)
    app.include_router(health_router)
    app.dependency_overrides[get_db] = _override_get_db
    return app


@pytest_asyncio.fixture()
async def client():
    """
    Per-test: fresh tables + fresh app (with disabled rate limits).
    """
    # Fresh schema
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    # Reset the module-level limiter's storage (the one used by @limiter.limit decorators)
    from app.routers.tickets import limiter as router_limiter
    try:
        router_limiter._limiter.reset()
    except AttributeError:
        try:
            # Different slowapi versions store it differently
            if hasattr(router_limiter, '_storage'):
                router_limiter._storage.reset()
        except Exception:
            pass

    app = _build_test_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


# ─── Shared test data ────────────────────────────────────────────

VALID_TICKET = {
    "customer_name": "Ravi Sharma",
    "customer_email": "ravi@example.com",
    "subject": "Payment not processing",
    "description": "I tried paying but got error 500 on the checkout page",
    "priority": "High",
}
