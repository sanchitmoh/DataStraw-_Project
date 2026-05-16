"""
Ticket service — all business logic lives here.
Routers call this. This calls the repository. Never the other way.
"""

import math
import logging
from datetime import datetime, timezone

from app.exceptions import InvalidStatusTransitionError, TicketNotFoundError
from app.models.enums import TicketStatus, TicketPriority
from app.models.note import Note
from app.models.ticket import Ticket
from app.repositories.ticket_repository import TicketRepository
from app.schemas.ticket import (
    TicketCreate,
    TicketUpdate,
    TicketResponse,
    TicketDetailResponse,
    TicketListResponse,
    TicketStatsResponse,
)
from app.schemas.note import NoteResponse
from app.schemas.common import PaginationMeta

logger = logging.getLogger(__name__)

# Allowed status transitions — prevents invalid state changes
VALID_TRANSITIONS: dict[str, set[str]] = {
    TicketStatus.OPEN.value: {TicketStatus.IN_PROGRESS.value, TicketStatus.CLOSED.value},
    TicketStatus.IN_PROGRESS.value: {TicketStatus.OPEN.value, TicketStatus.CLOSED.value},
    TicketStatus.CLOSED.value: {TicketStatus.OPEN.value},  # Allow reopen
}


class TicketService:
    """Business logic layer — operates on domain concepts, not HTTP."""

    def __init__(self, repo: TicketRepository):
        self.repo = repo

    # ─── Create ───────────────────────────────────────────────────

    async def create_ticket(self, data: TicketCreate) -> TicketResponse:
        """Create a new ticket with auto-generated ID."""
        ticket_id = await self._generate_ticket_id()

        ticket = Ticket(
            ticket_id=ticket_id,
            customer_name=data.customer_name,
            customer_email=data.customer_email,
            subject=data.subject,
            description=data.description,
            status=TicketStatus.OPEN.value,
            priority=data.priority.value,
        )

        ticket = await self.repo.create(ticket)

        # Audit trail
        await self.repo.add_audit_log(
            ticket_id=ticket.ticket_id,
            action="CREATED",
            new_value=f"Status: {ticket.status}, Priority: {ticket.priority}",
        )

        logger.info(f"Ticket created: {ticket.ticket_id}")

        return TicketResponse(
            ticket_id=ticket.ticket_id,
            customer_name=ticket.customer_name,
            customer_email=ticket.customer_email,
            subject=ticket.subject,
            status=ticket.status,
            priority=ticket.priority,
            notes_count=0,
            created_at=ticket.created_at,
            updated_at=ticket.updated_at,
        )

    # ─── List / Search ────────────────────────────────────────────

    async def list_tickets(
        self,
        *,
        search: str | None = None,
        status: str | None = None,
        priority: str | None = None,
        page: int = 1,
        limit: int = 20,
        sort_by: str = "created_at",
        order: str = "desc",
    ) -> TicketListResponse:
        """Search, filter, and paginate tickets."""
        tickets, total = await self.repo.search(
            search=search,
            status=status,
            priority=priority,
            page=page,
            limit=limit,
            sort_by=sort_by,
            order=order,
        )

        # Batch fetch note counts (prevents N+1)
        ticket_ids = [t.ticket_id for t in tickets]
        notes_counts = await self.repo.get_notes_count_for_tickets(ticket_ids)

        pages = math.ceil(total / limit) if total > 0 else 1

        return TicketListResponse(
            data=[
                TicketResponse(
                    ticket_id=t.ticket_id,
                    customer_name=t.customer_name,
                    customer_email=t.customer_email,
                    subject=t.subject,
                    status=t.status,
                    priority=t.priority,
                    notes_count=notes_counts.get(t.ticket_id, 0),
                    created_at=t.created_at,
                    updated_at=t.updated_at,
                )
                for t in tickets
            ],
            pagination=PaginationMeta(
                page=page,
                limit=limit,
                total=total,
                pages=pages,
            ),
        )

    # ─── Get Detail ───────────────────────────────────────────────

    async def get_ticket(self, ticket_id: str) -> TicketDetailResponse:
        """Get full ticket details including notes."""
        ticket = await self.repo.get_by_ticket_id(ticket_id)
        if not ticket:
            raise TicketNotFoundError(ticket_id)

        return TicketDetailResponse(
            ticket_id=ticket.ticket_id,
            customer_name=ticket.customer_name,
            customer_email=ticket.customer_email,
            subject=ticket.subject,
            description=ticket.description,
            status=ticket.status,
            priority=ticket.priority,
            notes=[
                NoteResponse(
                    id=n.id,
                    ticket_id=n.ticket_id,
                    note_text=n.note_text,
                    author=n.author,
                    created_at=n.created_at,
                )
                for n in ticket.notes
            ],
            created_at=ticket.created_at,
            updated_at=ticket.updated_at,
        )

    # ─── Update ───────────────────────────────────────────────────

    async def update_ticket(
        self, ticket_id: str, data: TicketUpdate
    ) -> TicketDetailResponse:
        """Update ticket status, priority, and/or add a note."""
        ticket = await self.repo.get_by_ticket_id(ticket_id)
        if not ticket:
            raise TicketNotFoundError(ticket_id)

        # Status change with transition validation
        if data.status and data.status.value != ticket.status:
            self._validate_status_transition(ticket.status, data.status.value)
            old_status = ticket.status
            ticket.status = data.status.value
            ticket.updated_at = datetime.now(timezone.utc)

            await self.repo.add_audit_log(
                ticket_id=ticket.ticket_id,
                action="STATUS_CHANGED",
                old_value=old_status,
                new_value=data.status.value,
            )
            logger.info(
                f"Ticket {ticket_id}: status {old_status} → {data.status.value}"
            )

        # Priority change
        if data.priority and data.priority.value != ticket.priority:
            old_priority = ticket.priority
            ticket.priority = data.priority.value
            ticket.updated_at = datetime.now(timezone.utc)

            await self.repo.add_audit_log(
                ticket_id=ticket.ticket_id,
                action="PRIORITY_CHANGED",
                old_value=old_priority,
                new_value=data.priority.value,
            )

        # Add note
        if data.note_text:
            note = Note(
                ticket_id=ticket.ticket_id,
                note_text=data.note_text,
                author="Support Agent",
            )
            await self.repo.add_note(note)
            await self.repo.add_audit_log(
                ticket_id=ticket.ticket_id,
                action="NOTE_ADDED",
                new_value=data.note_text[:100],  # Truncate for audit
            )

        ticket = await self.repo.update(ticket)

        # Re-fetch to get updated notes list
        return await self.get_ticket(ticket_id)

    # ─── Delete (Soft) ────────────────────────────────────────────

    async def delete_ticket(self, ticket_id: str) -> dict:
        """Soft delete a ticket."""
        ticket = await self.repo.get_by_ticket_id(ticket_id)
        if not ticket:
            raise TicketNotFoundError(ticket_id)

        await self.repo.soft_delete(ticket)
        await self.repo.add_audit_log(
            ticket_id=ticket.ticket_id,
            action="DELETED",
            old_value=f"Status: {ticket.status}",
        )

        logger.info(f"Ticket soft deleted: {ticket_id}")
        return {"success": True, "ticket_id": ticket_id}

    # ─── Stats ────────────────────────────────────────────────────

    async def get_stats(self) -> TicketStatsResponse:
        """Get dashboard summary statistics."""
        stats = await self.repo.get_stats()
        return TicketStatsResponse(**stats)

    # ─── Audit Trail ──────────────────────────────────────────────

    async def get_audit_logs(
        self,
        *,
        ticket_id: str | None = None,
        page: int = 1,
        limit: int = 50,
    ) -> dict:
        """Get paginated audit logs, optionally filtered by ticket."""
        logs, total = await self.repo.get_audit_logs(
            ticket_id=ticket_id, page=page, limit=limit,
        )
        pages = math.ceil(total / limit) if total > 0 else 1
        return {
            "data": logs,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": pages,
            },
        }

    # ─── CSV Export ───────────────────────────────────────────────

    async def export_tickets_csv(self) -> str:
        """Generate CSV string of all tickets."""
        tickets = await self.repo.get_all_tickets_for_export()
        import csv
        import io
        output = io.StringIO()
        writer = csv.writer(output, lineterminator='\n')
        writer.writerow([
            "Ticket ID", "Customer Name", "Email", "Subject",
            "Status", "Priority", "Created At", "Updated At",
        ])
        for t in tickets:
            writer.writerow([
                t.ticket_id, t.customer_name, t.customer_email,
                t.subject, t.status, t.priority,
                t.created_at.isoformat() if t.created_at else "",
                t.updated_at.isoformat() if t.updated_at else "",
            ])
        return output.getvalue()

    # ─── Helpers (private) ────────────────────────────────────────

    async def _generate_ticket_id(self) -> str:
        """Generate the next ticket ID: TKT-0001, TKT-0002, ..."""
        next_num = await self.repo.get_next_ticket_number()
        return f"TKT-{next_num:04d}"

    @staticmethod
    def _validate_status_transition(current: str, target: str) -> None:
        """Enforce allowed status transitions."""
        allowed = VALID_TRANSITIONS.get(current, set())
        if target not in allowed:
            raise InvalidStatusTransitionError(current, target)
