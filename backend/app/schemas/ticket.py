"""
Ticket schemas — request/response contracts for all ticket endpoints.
"""

from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator
import bleach

from app.models.enums import TicketPriority, TicketStatus
from app.schemas.common import PaginationMeta
from app.schemas.note import NoteResponse


class TicketCreate(BaseModel):
    """Schema for creating a new ticket."""
    customer_name: str = Field(..., min_length=2, max_length=255)
    customer_email: EmailStr
    subject: str = Field(..., min_length=3, max_length=500)
    description: str = Field(..., min_length=10, max_length=5000)
    priority: TicketPriority = TicketPriority.MEDIUM

    @field_validator("customer_name", "subject", "description", mode="before")
    @classmethod
    def sanitize_html(cls, v: str) -> str:
        """Strip any HTML/script tags to prevent XSS."""
        if isinstance(v, str):
            return bleach.clean(v, tags=[], strip=True)
        return v


class TicketUpdate(BaseModel):
    """Schema for updating a ticket — all fields optional."""
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    note_text: str | None = Field(None, min_length=1, max_length=5000)

    @field_validator("note_text", mode="before")
    @classmethod
    def sanitize_html(cls, v: str | None) -> str | None:
        if isinstance(v, str):
            return bleach.clean(v, tags=[], strip=True)
        return v


class TicketResponse(BaseModel):
    """Schema for ticket in list responses (compact)."""
    ticket_id: str
    customer_name: str
    customer_email: str
    subject: str
    status: str
    priority: str
    notes_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TicketDetailResponse(BaseModel):
    """Schema for single ticket with full details + notes."""
    ticket_id: str
    customer_name: str
    customer_email: str
    subject: str
    description: str
    status: str
    priority: str
    notes: list[NoteResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TicketListResponse(BaseModel):
    """Paginated list of tickets."""
    data: list[TicketResponse]
    pagination: PaginationMeta


class TicketStatsResponse(BaseModel):
    """Dashboard stats summary."""
    total: int = 0
    open: int = 0
    in_progress: int = 0
    closed: int = 0
    urgent: int = 0
    created_today: int = 0
