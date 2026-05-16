"""
Tickets API router — all /api/tickets endpoints.
HTTP concerns only — delegates everything to the service layer.
"""

import logging
from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import Response
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.dependencies import get_db
from app.repositories.ticket_repository import TicketRepository
from app.services.ticket_service import TicketService
from app.schemas.ticket import (
    TicketCreate,
    TicketUpdate,
    TicketDetailResponse,
    TicketListResponse,
    TicketStatsResponse,
)
from app.schemas.common import ErrorResponse, AuditLogListResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])

# Rate limiter
limiter = Limiter(key_func=get_remote_address)


def _get_service(db: AsyncSession = Depends(get_db)) -> TicketService:
    """Build the service with its repository — dependency chain."""
    repo = TicketRepository(db)
    return TicketService(repo)


# ─── CREATE ───────────────────────────────────────────────────────

@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new support ticket",
    description="Creates a ticket with auto-generated ID. All text fields are sanitized against XSS.",
    responses={
        201: {"description": "Ticket created successfully"},
        422: {"description": "Validation error", "model": ErrorResponse},
    },
)
@limiter.limit(settings.RATE_LIMIT_CREATE)
async def create_ticket(
    request: Request,
    data: TicketCreate,
    service: TicketService = Depends(_get_service),
):
    return await service.create_ticket(data)


# ─── LIST / SEARCH ────────────────────────────────────────────────

@router.get(
    "",
    response_model=TicketListResponse,
    summary="List tickets with search, filter, and pagination",
    description="Search across names, emails, IDs, subjects. Filter by status and priority. Paginated.",
)
@limiter.limit(settings.RATE_LIMIT_DEFAULT)
async def list_tickets(
    request: Request,
    search: str | None = Query(None, min_length=2, max_length=255, description="Search term (min 2 chars)"),
    status_filter: str | None = Query(
        None, alias="status", description="Filter by status: Open, In Progress, Closed"
    ),
    priority: str | None = Query(None, description="Filter by priority"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(
        settings.DEFAULT_PAGE_SIZE,
        ge=1,
        le=settings.MAX_PAGE_SIZE,
        description="Items per page (max 100)",
    ),
    sort_by: str = Query("created_at", description="Sort field"),
    order: str = Query("desc", pattern="^(asc|desc)$", description="Sort order"),
    service: TicketService = Depends(_get_service),
):
    return await service.list_tickets(
        search=search,
        status=status_filter,
        priority=priority,
        page=page,
        limit=limit,
        sort_by=sort_by,
        order=order,
    )


# ─── STATS ────────────────────────────────────────────────────────

@router.get(
    "/stats/summary",
    response_model=TicketStatsResponse,
    summary="Get dashboard statistics",
    description="Returns total, open, in-progress, closed, urgent counts and today's tickets.",
)
@limiter.limit(settings.RATE_LIMIT_DEFAULT)
async def get_stats(
    request: Request,
    service: TicketService = Depends(_get_service),
):
    return await service.get_stats()


# ─── AUDIT TRAIL ──────────────────────────────────────────────────

@router.get(
    "/audit/logs",
    response_model=AuditLogListResponse,
    summary="Get audit trail logs",
    description="Returns paginated audit logs. Optionally filter by ticket ID.",
)
@limiter.limit(settings.RATE_LIMIT_DEFAULT)
async def get_audit_logs(
    request: Request,
    ticket_id: str | None = Query(None, description="Filter by ticket ID"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    service: TicketService = Depends(_get_service),
):
    return await service.get_audit_logs(
        ticket_id=ticket_id, page=page, limit=limit,
    )


# ─── CSV EXPORT ───────────────────────────────────────────────────

@router.get(
    "/export/csv",
    summary="Export all tickets as CSV",
    description="Downloads all active tickets in CSV format for spreadsheet import.",
)
@limiter.limit("5/minute")
async def export_csv(
    request: Request,
    service: TicketService = Depends(_get_service),
):
    csv_data = await service.export_tickets_csv()
    
    return Response(
        content=csv_data.encode('utf-8'),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=tickets_export.csv",
            "Content-Type": "text/csv; charset=utf-8",
        },
    )


# ─── GET DETAIL ───────────────────────────────────────────────────

@router.get(
    "/{ticket_id}",
    response_model=TicketDetailResponse,
    summary="Get ticket details with notes",
    description="Returns full ticket information including all notes/comments.",
    responses={404: {"description": "Ticket not found", "model": ErrorResponse}},
)
@limiter.limit(settings.RATE_LIMIT_DEFAULT)
async def get_ticket(
    request: Request,
    ticket_id: str,
    service: TicketService = Depends(_get_service),
):
    return await service.get_ticket(ticket_id)


# ─── UPDATE ───────────────────────────────────────────────────────

@router.put(
    "/{ticket_id}",
    response_model=TicketDetailResponse,
    summary="Update ticket status, priority, or add a note",
    description="Validates status transitions. Automatically logs changes to audit trail.",
    responses={
        400: {"description": "Invalid status transition", "model": ErrorResponse},
        404: {"description": "Ticket not found", "model": ErrorResponse},
    },
)
@limiter.limit(settings.RATE_LIMIT_UPDATE)
async def update_ticket(
    request: Request,
    ticket_id: str,
    data: TicketUpdate,
    service: TicketService = Depends(_get_service),
):
    return await service.update_ticket(ticket_id, data)


# ─── DELETE (SOFT) ────────────────────────────────────────────────

@router.delete(
    "/{ticket_id}",
    summary="Soft delete a ticket",
    description="Marks ticket as deleted without removing data. Recoverable.",
    responses={404: {"description": "Ticket not found", "model": ErrorResponse}},
)
@limiter.limit(settings.RATE_LIMIT_CREATE)
async def delete_ticket(
    request: Request,
    ticket_id: str,
    service: TicketService = Depends(_get_service),
):
    return await service.delete_ticket(ticket_id)

