"""
Integration tests for the Tickets API.
Tests the full request → router → service → repository → DB round trip.
"""

import pytest
from httpx import AsyncClient
from tests.conftest import VALID_TICKET


@pytest.mark.asyncio
class TestCreateTicket:
    """POST /api/tickets"""

    async def test_create_ticket_success(self, client: AsyncClient):
        response = await client.post("/api/tickets", json=VALID_TICKET)
        assert response.status_code == 201
        data = response.json()
        assert data["ticket_id"].startswith("TKT-")
        assert data["status"] == "Open"
        assert data["priority"] == "High"
        assert data["customer_name"] == "Ravi Sharma"

    async def test_create_ticket_validation_error(self, client: AsyncClient):
        """Missing required fields should return 422."""
        response = await client.post("/api/tickets", json={
            "customer_name": "A",  # too short (min 2)
        })
        assert response.status_code == 422

    async def test_create_ticket_invalid_email(self, client: AsyncClient):
        """Invalid email format should return 422."""
        response = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "customer_email": "not-an-email",
        })
        assert response.status_code == 422

    async def test_create_ticket_default_priority(self, client: AsyncClient):
        """Priority should default to Medium if not provided."""
        data = {k: v for k, v in VALID_TICKET.items() if k != "priority"}
        response = await client.post("/api/tickets", json=data)
        assert response.status_code == 201
        assert response.json()["priority"] == "Medium"


@pytest.mark.asyncio
class TestListTickets:
    """GET /api/tickets"""

    async def test_list_empty(self, client: AsyncClient):
        response = await client.get("/api/tickets")
        assert response.status_code == 200
        data = response.json()
        assert data["data"] == []
        assert data["pagination"]["total"] == 0

    async def test_list_with_tickets(self, client: AsyncClient):
        # Create 3 tickets
        for i in range(3):
            await client.post("/api/tickets", json={
                **VALID_TICKET,
                "subject": f"Issue {i+1}",
            })

        response = await client.get("/api/tickets")
        assert response.status_code == 200
        data = response.json()
        assert data["pagination"]["total"] == 3
        assert len(data["data"]) == 3

    async def test_filter_by_status(self, client: AsyncClient):
        # Create a ticket
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        # Update status to In Progress
        await client.put(f"/api/tickets/{ticket_id}", json={
            "status": "In Progress",
        })

        # Filter for Open tickets — should not include our ticket
        response = await client.get("/api/tickets?status=Open")
        assert response.status_code == 200
        assert response.json()["pagination"]["total"] == 0

        # Filter for In Progress — should find it
        response = await client.get("/api/tickets?status=In Progress")
        assert response.status_code == 200
        assert response.json()["pagination"]["total"] == 1

    async def test_search(self, client: AsyncClient):
        await client.post("/api/tickets", json=VALID_TICKET)

        # Search by name
        response = await client.get("/api/tickets?search=Ravi")
        assert response.status_code == 200
        assert response.json()["pagination"]["total"] == 1

        # Search by non-existing term
        response = await client.get("/api/tickets?search=nonexistent")
        assert response.status_code == 200
        assert response.json()["pagination"]["total"] == 0

    async def test_pagination(self, client: AsyncClient):
        # Create 5 tickets
        for i in range(5):
            await client.post("/api/tickets", json={
                **VALID_TICKET,
                "subject": f"Issue {i+1}",
            })

        # Get page 1, limit 2
        response = await client.get("/api/tickets?page=1&limit=2")
        data = response.json()
        assert len(data["data"]) == 2
        assert data["pagination"]["total"] == 5
        assert data["pagination"]["pages"] == 3


@pytest.mark.asyncio
class TestGetTicket:
    """GET /api/tickets/{ticket_id}"""

    async def test_get_ticket_success(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        response = await client.get(f"/api/tickets/{ticket_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["ticket_id"] == ticket_id
        assert data["description"] == VALID_TICKET["description"]
        assert data["notes"] == []

    async def test_get_ticket_not_found(self, client: AsyncClient):
        response = await client.get("/api/tickets/TKT-9999")
        assert response.status_code == 404


@pytest.mark.asyncio
class TestUpdateTicket:
    """PUT /api/tickets/{ticket_id}"""

    async def test_update_status(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        response = await client.put(f"/api/tickets/{ticket_id}", json={
            "status": "In Progress",
        })
        assert response.status_code == 200
        assert response.json()["status"] == "In Progress"

    async def test_add_note(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        response = await client.put(f"/api/tickets/{ticket_id}", json={
            "note_text": "Customer called back, issue is urgent.",
        })
        assert response.status_code == 200
        assert len(response.json()["notes"]) == 1
        assert response.json()["notes"][0]["note_text"] == "Customer called back, issue is urgent."

    async def test_invalid_status_transition(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        # Close it first
        await client.put(f"/api/tickets/{ticket_id}", json={"status": "Closed"})

        # Try setting to In Progress from Closed — should fail
        response = await client.put(f"/api/tickets/{ticket_id}", json={
            "status": "In Progress",
        })
        assert response.status_code == 400

    async def test_update_not_found(self, client: AsyncClient):
        response = await client.put("/api/tickets/TKT-9999", json={
            "status": "Closed",
        })
        assert response.status_code == 404


@pytest.mark.asyncio
class TestDeleteTicket:
    """DELETE /api/tickets/{ticket_id}"""

    async def test_soft_delete(self, client: AsyncClient):
        create_resp = await client.post("/api/tickets", json=VALID_TICKET)
        ticket_id = create_resp.json()["ticket_id"]

        # Delete
        response = await client.delete(f"/api/tickets/{ticket_id}")
        assert response.status_code == 200
        assert response.json()["success"] is True

        # Should no longer appear in list
        list_resp = await client.get("/api/tickets")
        assert list_resp.json()["pagination"]["total"] == 0

        # Should return 404 on direct fetch
        get_resp = await client.get(f"/api/tickets/{ticket_id}")
        assert get_resp.status_code == 404


@pytest.mark.asyncio
class TestStats:
    """GET /api/tickets/stats/summary"""

    async def test_stats_empty(self, client: AsyncClient):
        response = await client.get("/api/tickets/stats/summary")
        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 0
        assert data["open"] == 0

    async def test_stats_with_data(self, client: AsyncClient):
        # Create 2 tickets
        resp1 = await client.post("/api/tickets", json=VALID_TICKET)
        resp2 = await client.post("/api/tickets", json={
            **VALID_TICKET,
            "subject": "Another issue",
            "priority": "Urgent",
        })

        # Close one
        ticket_id = resp1.json()["ticket_id"]
        await client.put(f"/api/tickets/{ticket_id}", json={"status": "Closed"})

        response = await client.get("/api/tickets/stats/summary")
        data = response.json()
        assert data["total"] == 2
        assert data["open"] == 1
        assert data["closed"] == 1
        assert data["urgent"] == 1
