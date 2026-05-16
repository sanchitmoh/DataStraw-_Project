"""
Security-focused tests — XSS, injection attempts, and input validation.
"""

import pytest
from httpx import AsyncClient
from tests.conftest import VALID_TICKET


@pytest.mark.asyncio
class TestXSSSanitization:
    """Verify bleach strips dangerous HTML tags from all text inputs."""

    async def test_script_tag_stripped_from_name(self, client: AsyncClient):
        response = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "customer_name": "<script>alert('xss')</script>Ravi",
        })
        assert response.status_code == 201
        name = response.json()["customer_name"]
        # bleach strips the <script> tags but keeps inner text
        assert "<script>" not in name
        assert "</script>" not in name

    async def test_script_tag_stripped_from_subject(self, client: AsyncClient):
        response = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "subject": "<img src=x onerror=alert(1)>Bug report",
        })
        assert response.status_code == 201
        subject = response.json()["subject"]
        assert "<img" not in subject
        assert "onerror" not in subject

    async def test_html_stripped_from_notes(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        response = await client.put(f"/api/tickets/{ticket_id}", json={
            "note_text": "<b>Bold</b> and <script>evil()</script> text",
        })
        assert response.status_code == 200
        note_text = response.json()["notes"][0]["note_text"]
        # Tags are stripped, but text content remains
        assert "<script>" not in note_text
        assert "<b>" not in note_text
        assert "text" in note_text  # plain text content preserved


@pytest.mark.asyncio
class TestInputValidation:
    """Verify Pydantic validation rejects bad inputs."""

    async def test_empty_customer_name(self, client: AsyncClient):
        response = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "customer_name": "",
        })
        assert response.status_code == 422

    async def test_description_too_short(self, client: AsyncClient):
        response = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "description": "short",  # min 10 chars
        })
        assert response.status_code == 422

    async def test_invalid_priority_value(self, client: AsyncClient):
        response = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "priority": "SuperCritical",  # not a valid enum
        })
        assert response.status_code == 422

    async def test_invalid_status_value(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        response = await client.put(f"/api/tickets/{ticket_id}", json={
            "status": "InvalidStatus",
        })
        assert response.status_code == 422

    async def test_pagination_limit_max(self, client: AsyncClient):
        """Limit cannot exceed MAX_PAGE_SIZE (100)."""
        response = await client.get("/api/tickets?limit=999")
        assert response.status_code == 422


@pytest.mark.asyncio
class TestHealthEndpoint:
    """GET /health"""

    async def test_health_check(self, client: AsyncClient):
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data
