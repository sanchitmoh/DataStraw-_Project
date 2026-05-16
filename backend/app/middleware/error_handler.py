"""
Global error handlers — catches unhandled exceptions AND HTTPExceptions
to return a consistent JSON shape: {detail, error_code, request_id}.
"""

import logging
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all handler for unhandled exceptions."""
    request_id = getattr(request.state, "request_id", "unknown")

    # Log the full error internally
    logger.error(
        f"Unhandled error [request_id={request_id}]: {type(exc).__name__}: {exc}",
        exc_info=True,
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": "An internal error occurred. Please try again later.",
            "error_code": "INTERNAL_ERROR",
            "request_id": request_id,
        },
    )


async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Override FastAPI's default HTTPException handler to include error_code + request_id."""
    request_id = getattr(request.state, "request_id", "unknown")

    # Custom exceptions carry error_code; standard HTTPException doesn't
    error_code = getattr(exc, "error_code", "HTTP_ERROR")

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.detail,
            "error_code": error_code,
            "request_id": request_id,
        },
        headers=getattr(exc, "headers", None),
    )
