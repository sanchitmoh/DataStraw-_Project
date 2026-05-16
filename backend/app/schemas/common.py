"""
Common response schemas shared across endpoints.
"""

from datetime import datetime
from pydantic import BaseModel


class PaginationMeta(BaseModel):
    """Pagination metadata included in list responses."""
    page: int
    limit: int
    total: int
    pages: int


class ErrorResponse(BaseModel):
    """Standard error response shape."""
    detail: str
    error_code: str
    request_id: str | None = None


class HealthCheckResponse(BaseModel):
    """Health endpoint response."""
    status: str = "healthy"
    environment: str
    timestamp: datetime


class AuditLogResponse(BaseModel):
    """Single audit log entry."""
    id: int
    ticket_id: str
    action: str
    old_value: str | None = None
    new_value: str | None = None
    performed_by: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AuditLogListResponse(BaseModel):
    """Paginated audit log list."""
    data: list[AuditLogResponse]
    pagination: PaginationMeta
