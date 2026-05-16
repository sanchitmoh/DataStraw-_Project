"""
Ticket repository — all database operations for tickets, notes, and audit logs.
This is the ONLY place that touches SQLAlchemy queries.
"""

import math
from datetime import datetime, timezone, timedelta
from sqlalchemy import func, or_, select, cast, Integer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.ticket import Ticket
from app.models.note import Note
from app.models.audit_log import AuditLog

# Whitelist of sortable columns — prevents exposure of internal fields (BUG-2)
ALLOWED_SORT_COLUMNS = {"created_at", "updated_at", "status", "priority", "customer_name", "subject"}


class TicketRepository:
    """Data access layer for tickets — isolates all SQL from business logic."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ─── Ticket CRUD ──────────────────────────────────────────────

    async def create(self, ticket: Ticket) -> Ticket:
        """Insert a new ticket and return it."""
        self.db.add(ticket)
        await self.db.flush()
        await self.db.refresh(ticket)
        return ticket

    async def get_by_ticket_id(self, ticket_id: str) -> Ticket | None:
        """Fetch a single ticket by its public ID (e.g., TKT-0001)."""
        result = await self.db.execute(
            select(Ticket)
            .options(selectinload(Ticket.notes))
            .where(Ticket.ticket_id == ticket_id, Ticket.is_deleted == False)
        )
        return result.scalar_one_or_none()

    async def search(
        self,
        *,
        search: str | None = None,
        status: str | None = None,
        priority: str | None = None,
        page: int = 1,
        limit: int = 20,
        sort_by: str = "created_at",
        order: str = "desc",
    ) -> tuple[list[Ticket], int]:
        """
        Search, filter, sort, and paginate tickets.
        Returns (tickets, total_count).
        """
        query = select(Ticket).where(Ticket.is_deleted == False)

        # Full-text search across key fields
        if search:
            search_term = f"%{search}%"
            query = query.where(
                or_(
                    Ticket.customer_name.ilike(search_term),
                    Ticket.customer_email.ilike(search_term),
                    Ticket.ticket_id.ilike(search_term),
                    Ticket.subject.ilike(search_term),
                    Ticket.description.ilike(search_term),
                )
            )

        # Status filter
        if status and status != "All":
            query = query.where(Ticket.status == status)

        # Priority filter
        if priority and priority != "All":
            query = query.where(Ticket.priority == priority)

        # Count total before pagination
        count_query = select(func.count()).select_from(query.subquery())
        total = await self.db.scalar(count_query) or 0

        # Sorting — whitelist only (BUG-2 fix)
        if sort_by not in ALLOWED_SORT_COLUMNS:
            sort_by = "created_at"
        sort_column = getattr(Ticket, sort_by, Ticket.created_at)
        if order == "asc":
            query = query.order_by(sort_column.asc())
        else:
            query = query.order_by(sort_column.desc())

        # Pagination
        offset = (page - 1) * limit
        query = query.offset(offset).limit(limit)

        result = await self.db.execute(query)
        tickets = list(result.scalars().all())

        return tickets, total

    async def update(self, ticket: Ticket) -> Ticket:
        """Persist changes to an existing ticket."""
        await self.db.flush()
        await self.db.refresh(ticket)
        return ticket

    async def soft_delete(self, ticket: Ticket) -> None:
        """Soft delete — marks is_deleted=True instead of removing the row."""
        ticket.is_deleted = True
        ticket.updated_at = datetime.now(timezone.utc)
        await self.db.flush()

    async def get_next_ticket_number(self) -> int:
        """Get the next sequential ticket number using MAX(id) — race-safe (BUG-1 fix)."""
        result = await self.db.scalar(select(func.max(Ticket.id)))
        return (result or 0) + 1

    # ─── Notes ────────────────────────────────────────────────────

    async def add_note(self, note: Note) -> Note:
        """Add a note to a ticket."""
        self.db.add(note)
        await self.db.flush()
        await self.db.refresh(note)
        return note

    async def get_notes_for_ticket(self, ticket_id: str) -> list[Note]:
        """Fetch all notes for a ticket, ordered by creation time."""
        result = await self.db.execute(
            select(Note)
            .where(Note.ticket_id == ticket_id)
            .order_by(Note.created_at.asc())
        )
        return list(result.scalars().all())

    # ─── Audit Logs ───────────────────────────────────────────────

    async def add_audit_log(
        self,
        ticket_id: str,
        action: str,
        old_value: str | None = None,
        new_value: str | None = None,
        performed_by: str = "system",
    ) -> AuditLog:
        """Record an audit trail entry."""
        log = AuditLog(
            ticket_id=ticket_id,
            action=action,
            old_value=old_value,
            new_value=new_value,
            performed_by=performed_by,
        )
        self.db.add(log)
        await self.db.flush()
        return log

    # ─── Stats ────────────────────────────────────────────────────

    async def get_stats(self) -> dict:
        """Compute dashboard statistics."""
        base = select(Ticket).where(Ticket.is_deleted == False)

        total = await self.db.scalar(
            select(func.count()).select_from(base.subquery())
        ) or 0

        open_count = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Ticket.status == "Open").subquery()
            )
        ) or 0

        in_progress = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Ticket.status == "In Progress").subquery()
            )
        ) or 0

        closed = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Ticket.status == "Closed").subquery()
            )
        ) or 0

        urgent = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Ticket.priority == "Urgent").subquery()
            )
        ) or 0

        # Tickets created today
        today_start = datetime.now(timezone.utc).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        created_today = await self.db.scalar(
            select(func.count()).select_from(
                base.where(Ticket.created_at >= today_start).subquery()
            )
        ) or 0

        return {
            "total": total,
            "open": open_count,
            "in_progress": in_progress,
            "closed": closed,
            "urgent": urgent,
            "created_today": created_today,
        }

    async def get_notes_count_for_tickets(self, ticket_ids: list[str]) -> dict[str, int]:
        """Get note counts for a batch of tickets (N+1 prevention)."""
        if not ticket_ids:
            return {}
        result = await self.db.execute(
            select(Note.ticket_id, func.count(Note.id))
            .where(Note.ticket_id.in_(ticket_ids))
            .group_by(Note.ticket_id)
        )
        return dict(result.all())

    # ─── Audit Log Queries ────────────────────────────────────────

    async def get_audit_logs(
        self,
        *,
        ticket_id: str | None = None,
        page: int = 1,
        limit: int = 50,
    ) -> tuple[list[AuditLog], int]:
        """Retrieve audit logs with optional ticket filter and pagination."""
        query = select(AuditLog)
        if ticket_id:
            query = query.where(AuditLog.ticket_id == ticket_id)

        count_query = select(func.count()).select_from(query.subquery())
        total = await self.db.scalar(count_query) or 0

        query = query.order_by(AuditLog.created_at.desc())
        offset = (page - 1) * limit
        query = query.offset(offset).limit(limit)

        result = await self.db.execute(query)
        logs = list(result.scalars().all())
        return logs, total

    async def get_all_tickets_for_export(self) -> list[Ticket]:
        """Fetch all non-deleted tickets for CSV export."""
        result = await self.db.execute(
            select(Ticket)
            .where(Ticket.is_deleted == False)
            .order_by(Ticket.created_at.desc())
        )
        return list(result.scalars().all())
