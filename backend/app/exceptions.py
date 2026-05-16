"""
Custom exceptions with structured error codes.
"""

from fastapi import HTTPException, status


class TicketNotFoundError(HTTPException):
    """Raised when a ticket_id does not exist."""
    def __init__(self, ticket_id: str):
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{ticket_id}' not found",
        )
        self.error_code = "TICKET_NOT_FOUND"


class InvalidStatusTransitionError(HTTPException):
    """Raised when a status transition is not allowed."""
    def __init__(self, current: str, target: str):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition from '{current}' to '{target}'",
        )
        self.error_code = "INVALID_STATUS_TRANSITION"


class DuplicateTicketError(HTTPException):
    """Raised when ticket_id already exists (should not happen)."""
    def __init__(self, ticket_id: str):
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ticket '{ticket_id}' already exists",
        )
        self.error_code = "DUPLICATE_TICKET"
