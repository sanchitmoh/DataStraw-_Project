"""
Note schemas — request/response contracts for ticket notes.
"""

from datetime import datetime
from pydantic import BaseModel, Field, field_validator
import bleach


class NoteCreate(BaseModel):
    """Schema for adding a note to a ticket."""
    note_text: str = Field(..., min_length=1, max_length=5000, description="Note content")
    author: str = Field(default="Support Agent", max_length=255)

    @field_validator("note_text", "author", mode="before")
    @classmethod
    def sanitize_html(cls, v: str) -> str:
        if isinstance(v, str):
            return bleach.clean(v, tags=[], strip=True)
        return v


class NoteResponse(BaseModel):
    """Schema for note in API responses."""
    id: int
    ticket_id: str
    note_text: str
    author: str
    created_at: datetime

    model_config = {"from_attributes": True}
