# 🏗️ Datastraw Support CRM — Industry-Ready Implementation Plan

> **Stack:** Python 3.12 + FastAPI + PostgreSQL 16 + React 18 (Vite 5) + Tailwind CSS 3  
> **Deploy:** Railway (backend + DB) · Vercel (frontend)  
> **Architecture:** Clean Layered + Repository Pattern + Service Layer  
> **Timeline:** 3 days · **Goal:** Production-grade, security-first

---

## 1. Architecture Overview

```mermaid
graph TB
    subgraph "Frontend — Vercel CDN"
        UI["React SPA<br/>Vite + Tailwind"]
    end

    subgraph "Backend — Railway"
        API["FastAPI<br/>Router Layer"]
        SVC["Service Layer<br/>Business Logic"]
        REPO["Repository Layer<br/>Data Access"]
        MW["Middleware Stack<br/>CORS · Rate Limit · Security Headers"]
    end

    subgraph "Data — Railway Postgres"
        DB[("PostgreSQL 16<br/>tickets · notes · audit_logs")]
    end

    UI -->|"HTTPS / JSON"| MW --> API --> SVC --> REPO --> DB
```

### Architectural Principles (Deep-Module Design)

| Principle | How We Apply It |
|---|---|
| **Deep Modules** | Service layer hides all business logic behind a narrow interface — callers never touch ORM |
| **Seams** | Repository interface is the seam between business logic and storage — swappable for tests |
| **Locality** | All ticket-related logic lives in `ticket_service.py` — one place to change, one place to test |
| **Deletion Test** | Every module passes: remove it and complexity reappears across callers |

---

## 2. Project Structure

```
support-crm/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                    # App factory, lifespan, middleware registration
│   │   ├── config.py                  # pydantic-settings, env-driven config
│   │   ├── database.py                # Engine, async session factory, Base
│   │   ├── dependencies.py            # Dependency injection (get_db, get_settings)
│   │   ├── exceptions.py              # Custom exception classes + handlers
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── base.py               # TimestampMixin, Base declarative
│   │   │   ├── ticket.py             # Ticket ORM model
│   │   │   ├── note.py               # Note ORM model
│   │   │   └── enums.py              # TicketStatus, TicketPriority enums
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── ticket.py             # Create / Update / Response / List schemas
│   │   │   ├── note.py               # NoteCreate / NoteResponse
│   │   │   └── common.py             # PaginatedResponse, ErrorResponse, HealthCheck
│   │   ├── repositories/
│   │   │   ├── __init__.py
│   │   │   ├── base.py               # Abstract base repository
│   │   │   └── ticket_repository.py   # Ticket + Note data access
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   └── ticket_service.py      # All business logic
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── tickets.py             # /api/tickets endpoints
│   │   │   └── health.py              # /health endpoint
│   │   └── middleware/
│   │       ├── __init__.py
│   │       ├── security_headers.py    # OWASP security headers
│   │       ├── request_id.py          # X-Request-ID injection
│   │       └── error_handler.py       # Global exception → JSON
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 001_initial_schema.py
│   ├── tests/
│   │   ├── conftest.py                # Fixtures: test DB, async client
│   │   ├── test_tickets_api.py        # Integration tests
│   │   ├── test_ticket_service.py     # Unit tests (mocked repo)
│   │   └── test_security.py           # XSS, injection, validation tests
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── Procfile
│   └── .env.example
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── main.jsx                   # React entry + providers
│   │   ├── App.jsx                    # Router setup
│   │   ├── api/
│   │   │   ├── client.js              # Axios instance + interceptors
│   │   │   └── tickets.js             # Typed API functions
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AppShell.jsx       # Sidebar + header + main
│   │   │   │   ├── Navbar.jsx
│   │   │   │   └── Sidebar.jsx
│   │   │   ├── tickets/
│   │   │   │   ├── TicketTable.jsx
│   │   │   │   ├── TicketRow.jsx
│   │   │   │   ├── TicketForm.jsx
│   │   │   │   ├── StatusBadge.jsx
│   │   │   │   ├── PriorityBadge.jsx
│   │   │   │   ├── NoteTimeline.jsx
│   │   │   │   └── NoteForm.jsx
│   │   │   └── ui/
│   │   │       ├── SearchBar.jsx
│   │   │       ├── FilterTabs.jsx
│   │   │       ├── Pagination.jsx
│   │   │       ├── EmptyState.jsx
│   │   │       ├── LoadingSkeleton.jsx
│   │   │       ├── Toast.jsx
│   │   │       ├── StatsCard.jsx
│   │   │       └── Modal.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CreateTicket.jsx
│   │   │   ├── TicketDetail.jsx
│   │   │   └── NotFound.jsx
│   │   ├── hooks/
│   │   │   ├── useTickets.js          # Ticket list + search + filter state
│   │   │   ├── useTicket.js           # Single ticket fetch
│   │   │   └── useDebounce.js         # Debounce utility
│   │   ├── context/
│   │   │   └── ToastContext.jsx
│   │   └── utils/
│   │       ├── formatDate.js          # Relative timestamps
│   │       └── constants.js           # Status/Priority enums
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
├── .gitignore
├── .env.example
└── README.md
```

---

## 3. Database Schema (Production-Grade)

### 3.1 `tickets` Table

```sql
CREATE TABLE tickets (
    id              SERIAL PRIMARY KEY,
    ticket_id       VARCHAR(20) UNIQUE NOT NULL,       -- TKT-0001
    customer_name   VARCHAR(255) NOT NULL,
    customer_email  VARCHAR(255) NOT NULL,
    subject         VARCHAR(500) NOT NULL,
    description     TEXT NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'Open'
                    CHECK (status IN ('Open', 'In Progress', 'Closed')),
    priority        VARCHAR(20) NOT NULL DEFAULT 'Medium'
                    CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    is_deleted      BOOLEAN NOT NULL DEFAULT FALSE,    -- Soft delete
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX idx_tickets_status     ON tickets(status) WHERE is_deleted = FALSE;
CREATE INDEX idx_tickets_priority   ON tickets(priority) WHERE is_deleted = FALSE;
CREATE INDEX idx_tickets_email      ON tickets(customer_email);
CREATE INDEX idx_tickets_created    ON tickets(created_at DESC);
CREATE INDEX idx_tickets_ticket_id  ON tickets(ticket_id);

-- Full-text search (PostgreSQL GIN)
CREATE INDEX idx_tickets_fts ON tickets USING gin(
    to_tsvector('english', coalesce(customer_name,'') || ' ' ||
                           coalesce(subject,'') || ' ' ||
                           coalesce(description,''))
) WHERE is_deleted = FALSE;
```

### 3.2 `notes` Table

```sql
CREATE TABLE notes (
    id          SERIAL PRIMARY KEY,
    ticket_id   VARCHAR(20) NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    note_text   TEXT NOT NULL,
    author      VARCHAR(255) NOT NULL DEFAULT 'Support Agent',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notes_ticket    ON notes(ticket_id);
CREATE INDEX idx_notes_created   ON notes(created_at DESC);
```

### 3.3 `audit_logs` Table (Bonus — Shows Maturity)

```sql
CREATE TABLE audit_logs (
    id          SERIAL PRIMARY KEY,
    ticket_id   VARCHAR(20) NOT NULL,
    action      VARCHAR(50) NOT NULL,    -- CREATED, STATUS_CHANGED, NOTE_ADDED
    old_value   TEXT,
    new_value   TEXT,
    performed_by VARCHAR(255) DEFAULT 'system',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_ticket ON audit_logs(ticket_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
```

### 3.4 Entity Relationship Diagram

```mermaid
erDiagram
    TICKETS ||--o{ NOTES : "has many"
    TICKETS ||--o{ AUDIT_LOGS : "tracked by"

    TICKETS {
        int id PK
        varchar ticket_id UK "TKT-0001"
        varchar customer_name "NOT NULL"
        varchar customer_email "NOT NULL"
        varchar subject "NOT NULL"
        text description "NOT NULL"
        varchar status "Open|In Progress|Closed"
        varchar priority "Low|Medium|High|Urgent"
        boolean is_deleted "soft delete"
        timestamptz created_at
        timestamptz updated_at
    }

    NOTES {
        int id PK
        varchar ticket_id FK
        text note_text "NOT NULL"
        varchar author "default: Support Agent"
        timestamptz created_at
    }

    AUDIT_LOGS {
        int id PK
        varchar ticket_id
        varchar action "CREATED|STATUS_CHANGED|NOTE_ADDED"
        text old_value
        text new_value
        varchar performed_by
        timestamptz created_at
    }
```

---

## 4. API Specification

### 4.1 Endpoint Map

| Method | Path | Description | Rate Limit |
|--------|------|-------------|------------|
| `POST` | `/api/tickets` | Create ticket | 10/min |
| `GET` | `/api/tickets` | List + search + filter + paginate | 60/min |
| `GET` | `/api/tickets/{ticket_id}` | Get ticket + notes | 60/min |
| `PUT` | `/api/tickets/{ticket_id}` | Update status / add note | 30/min |
| `DELETE` | `/api/tickets/{ticket_id}` | Soft delete | 10/min |
| `GET` | `/api/tickets/stats/summary` | Dashboard stats | 60/min |
| `GET` | `/health` | Liveness check | None |

### 4.2 Request/Response Contracts

**POST /api/tickets**
```json
// Request
{
  "customer_name": "Ravi Sharma",
  "customer_email": "ravi@example.com",
  "subject": "Payment not processing",
  "description": "I tried paying but got error 500 on checkout",
  "priority": "High"
}

// Response 201
{
  "ticket_id": "TKT-0042",
  "customer_name": "Ravi Sharma",
  "status": "Open",
  "priority": "High",
  "created_at": "2026-05-16T10:30:00Z"
}
```

**GET /api/tickets?status=Open&search=ravi&page=1&limit=20&sort_by=created_at&order=desc**
```json
// Response 200
{
  "data": [
    {
      "ticket_id": "TKT-0042",
      "customer_name": "Ravi Sharma",
      "customer_email": "ravi@example.com",
      "subject": "Payment not processing",
      "status": "Open",
      "priority": "High",
      "created_at": "2026-05-16T10:30:00Z",
      "notes_count": 3
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

**GET /api/tickets/stats/summary**
```json
{
  "total": 156,
  "open": 42,
  "in_progress": 38,
  "closed": 76,
  "urgent": 5,
  "avg_resolution_hours": 18.5,
  "created_today": 8
}
```

### 4.3 Error Response Contract

All errors follow a consistent shape:
```json
{
  "detail": "Ticket not found",
  "error_code": "TICKET_NOT_FOUND",
  "request_id": "req_abc123"
}
```

---

## 5. Backend Implementation Patterns

### 5.1 Layered Architecture

```
Router (HTTP concerns only)
  → validates request shape via Pydantic
  → calls Service

Service (business logic only)
  → generates ticket IDs
  → enforces status transitions
  → calls Repository

Repository (data access only)
  → builds SQLAlchemy queries
  → handles pagination
  → returns ORM models
```

### 5.2 Key Code Patterns

**Config (pydantic-settings)**
```python
class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str = "change-me"
    ENVIRONMENT: Literal["development", "staging", "production"] = "development"
    CORS_ORIGINS: list[str] = ["http://localhost:5173"]
    RATE_LIMIT_PER_MINUTE: int = 60

    model_config = ConfigDict(env_file=".env")
```

**Repository Pattern**
```python
class TicketRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, ticket: Ticket) -> Ticket: ...
    async def get_by_ticket_id(self, ticket_id: str) -> Ticket | None: ...
    async def search(self, *, search: str | None, status: str | None,
                     page: int, limit: int) -> tuple[list[Ticket], int]: ...
    async def update(self, ticket: Ticket) -> Ticket: ...
    async def soft_delete(self, ticket: Ticket) -> None: ...
```

**Service Layer**
```python
class TicketService:
    def __init__(self, repo: TicketRepository):
        self.repo = repo

    async def create_ticket(self, data: TicketCreate) -> Ticket:
        ticket_id = await self._generate_ticket_id()
        ticket = Ticket(ticket_id=ticket_id, **data.model_dump())
        return await self.repo.create(ticket)

    async def update_ticket(self, ticket_id: str, data: TicketUpdate) -> Ticket:
        ticket = await self.repo.get_by_ticket_id(ticket_id)
        if not ticket:
            raise TicketNotFoundError(ticket_id)
        if data.status:
            self._validate_status_transition(ticket.status, data.status)
            ticket.status = data.status
        if data.note_text:
            note = Note(ticket_id=ticket_id, note_text=data.note_text)
            ticket.notes.append(note)
        return await self.repo.update(ticket)
```

**Pydantic Schemas with Sanitization**
```python
class TicketCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=255)
    customer_email: EmailStr
    subject: str = Field(..., min_length=3, max_length=500)
    description: str = Field(..., min_length=10, max_length=5000)
    priority: TicketPriority = TicketPriority.MEDIUM

    @field_validator("customer_name", "subject", "description", mode="before")
    @classmethod
    def sanitize(cls, v: str) -> str:
        return bleach.clean(v, strip=True)
```

---

## 6. Security Checklist

| Threat | Mitigation | Implementation |
|--------|-----------|----------------|
| SQL Injection | ORM-only queries | SQLAlchemy — never raw SQL with f-strings |
| XSS | Input sanitization + React escaping | `bleach.clean()` on all text inputs |
| CORS bypass | Whitelist origins | `CORSMiddleware(allow_origins=[...])` |
| Rate limiting | SlowAPI | 10/min create, 60/min read |
| Data exposure | No stack traces in responses | Global exception handler → generic JSON |
| Secrets leak | Env vars only | `pydantic-settings` + `.env` (gitignored) |
| OWASP headers | Security middleware | X-Frame-Options, CSP, HSTS, etc. |
| Enum injection | CHECK constraints + Pydantic | DB-level + app-level validation |
| Data dump | Pagination + max limit | `limit: int = Query(default=20, le=100)` |
| Request tracking | X-Request-ID | Middleware injects UUID per request |

---

## 7. Frontend Architecture

### 7.1 Pages & Features

| Page | Route | Features |
|------|-------|----------|
| **Dashboard** | `/` | Stats cards · Ticket table · Live search (debounced 300ms) · Status filter tabs · Priority filter · Pagination · Empty state |
| **Create Ticket** | `/create` | Form with real-time validation · Priority dropdown · Success toast + redirect |
| **Ticket Detail** | `/tickets/:id` | Full info card · Status update dropdown · Priority indicator · Note timeline · Add note form · Copy ID button |
| **404** | `*` | Clean error page with dashboard link |

### 7.2 Component Hierarchy

```
App
├── AppShell (Sidebar + Navbar + Outlet)
│   ├── Dashboard
│   │   ├── StatsCard × 4
│   │   ├── SearchBar
│   │   ├── FilterTabs
│   │   ├── TicketTable
│   │   │   └── TicketRow × N (StatusBadge, PriorityBadge)
│   │   ├── Pagination
│   │   └── EmptyState (conditional)
│   ├── CreateTicket
│   │   └── TicketForm
│   └── TicketDetail
│       ├── StatusBadge + PriorityBadge
│       ├── NoteTimeline
│       │   └── NoteItem × N
│       └── NoteForm
└── NotFound
```

### 7.3 State Management

No Redux needed — React state + custom hooks:

```
useTickets(search, status, page)  → { tickets, total, loading, error, refetch }
useTicket(ticketId)               → { ticket, loading, error, refetch }
useDebounce(value, delay)         → debouncedValue
```

### 7.4 Design System (Tailwind)

| Token | Value | Usage |
|-------|-------|-------|
| Primary | `indigo-600` | Buttons, links, active tabs |
| Success | `emerald-500` | Closed status badge |
| Warning | `amber-500` | In Progress badge |
| Info | `sky-500` | Open badge |
| Danger | `rose-500` | Urgent priority, delete |
| Surface | `slate-50` / `slate-900` | Light/dark card backgrounds |
| Font | Inter (Google Fonts) | All text |

---

## 8. Testing Strategy

| Layer | Tool | What We Test |
|-------|------|-------------|
| **Unit** | pytest + mock | Service logic: ID generation, status transitions, sanitization |
| **Integration** | pytest + httpx + test DB | Full API round-trips: create → list → get → update |
| **Security** | pytest | XSS payload stripping, invalid enum rejection, SQL injection attempts |
| **Frontend** | Manual | All pages load, search works, forms validate, toasts fire |

```python
# Key test: Status transition validation
async def test_cannot_reopen_closed_ticket():
    # Create → Close → try to set back to Open → should fail
    ...

# Key test: XSS sanitization
async def test_script_tags_stripped():
    response = await client.post("/api/tickets", json={
        "customer_name": "<script>alert('xss')</script>",
        ...
    })
    assert "<script>" not in response.json()["customer_name"]
```

---

## 9. Deployment Topology

```mermaid
graph LR
    subgraph "User"
        Browser["Browser"]
    end

    subgraph "Vercel (Frontend)"
        CDN["Vercel CDN"] --> SPA["React SPA"]
    end

    subgraph "Railway (Backend)"
        UVI["Uvicorn"] --> FAST["FastAPI App"]
        FAST --> PG[("PostgreSQL 16")]
    end

    Browser -->|HTTPS| CDN
    SPA -->|"API calls"| UVI
```

**Environment Variables:**

| Variable | Where | Example |
|----------|-------|---------|
| `DATABASE_URL` | Railway (auto) | `postgresql+asyncpg://...` |
| `SECRET_KEY` | Railway | `<random 64 chars>` |
| `ENVIRONMENT` | Railway | `production` |
| `CORS_ORIGINS` | Railway | `["https://crm.vercel.app"]` |
| `VITE_API_URL` | Vercel | `https://crm-api.up.railway.app` |

---

## 10. Dependencies

### Backend (`requirements.txt`)
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
sqlalchemy[asyncio]==2.0.35
asyncpg==0.30.0
alembic==1.14.0
pydantic[email]==2.9.0
pydantic-settings==2.6.0
python-dotenv==1.0.1
bleach==6.2.0
slowapi==0.1.9
httpx==0.28.0
pytest==8.3.0
pytest-asyncio==0.24.0
```

### Frontend (`package.json`)
```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    "axios": "^1.7.7",
    "react-hot-toast": "^2.4.1",
    "date-fns": "^4.1.0",
    "@heroicons/react": "^2.1.5"
  },
  "devDependencies": {
    "vite": "^5.4.0",
    "@vitejs/plugin-react": "^4.3.0",
    "tailwindcss": "^3.4.13",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47"
  }
}
```

---

## 11. Bonus Features (Ranked by Impact)

| # | Feature | Effort | Impact | Why It Impresses |
|---|---------|--------|--------|-----------------|
| 1 | Dashboard stats (total/open/closed/urgent) | 1h | ⭐⭐⭐ | Shows aggregate thinking |
| 2 | Priority field (Low/Medium/High/Urgent) | 30m | ⭐⭐⭐ | Extends the spec meaningfully |
| 3 | Pagination with page controls | 1h | ⭐⭐⭐ | Production necessity |
| 4 | Toast notifications on all actions | 30m | ⭐⭐ | Professional UX polish |
| 5 | Loading skeletons (not spinners) | 45m | ⭐⭐ | Modern UX pattern |
| 6 | Audit log trail | 1h | ⭐⭐⭐ | Enterprise-grade thinking |
| 7 | Soft delete instead of hard delete | 15m | ⭐⭐ | Data safety awareness |
| 8 | Relative timestamps ("2 hrs ago") | 15m | ⭐ | Nice detail |
| 9 | Copy ticket ID to clipboard | 10m | ⭐ | UX polish |

---

## 12. Day-by-Day Execution Plan

### Day 1 — Backend Complete
- [ ] Scaffold FastAPI project with folder structure
- [ ] Configure PostgreSQL + SQLAlchemy async engine
- [ ] Create ORM models (Ticket, Note, AuditLog) + enums
- [ ] Write Alembic migration
- [ ] Implement Repository layer
- [ ] Implement Service layer with ticket ID generation
- [ ] Build all API routers (CRUD + stats + health)
- [ ] Add Pydantic schemas with bleach sanitization
- [ ] Add middleware (CORS, rate limit, security headers, request ID)
- [ ] Add global error handler
- [ ] Write tests (create, list, search, update, XSS)
- [ ] Push to GitHub

### Day 2 — Frontend Complete
- [ ] Scaffold React + Vite + Tailwind
- [ ] Build AppShell layout (Sidebar, Navbar)
- [ ] Build Dashboard page (stats, table, search, filters, pagination)
- [ ] Build CreateTicket page (form, validation, toast)
- [ ] Build TicketDetail page (info card, status update, notes timeline)
- [ ] Build 404 page
- [ ] Connect all pages to backend API
- [ ] Add loading skeletons + empty states
- [ ] Mobile responsive pass

### Day 3 — Deploy + Polish
- [ ] Deploy backend to Railway + run migrations
- [ ] Deploy frontend to Vercel
- [ ] Test all features on live URL
- [ ] Add bonus features (audit log, soft delete)
- [ ] Write comprehensive README.md
- [ ] Record 3-5 min demo video
- [ ] Write submission email

---

## 13. Recommendations to Stand Out

> [!IMPORTANT]
> These are the differentiators that separate "acceptable" from "strong" in the evaluation rubric.

1. **Repository Pattern** — Most interns put SQL in routers. Separating data access shows architectural maturity.
2. **Audit Trail** — Logging who changed what and when is an enterprise expectation. 1 extra table, massive impression.
3. **Full-Text Search Index** — Using PostgreSQL GIN index for search instead of naive `LIKE` shows database knowledge.
4. **Status Transition Validation** — Preventing invalid transitions (e.g., Closed → Open) shows domain thinking.
5. **Request ID Middleware** — Every response has `X-Request-ID` for traceability. Takes 15 minutes, looks professional.
6. **Consistent Error Shape** — All errors return `{detail, error_code, request_id}` — not random strings.
7. **Loading Skeletons** — Use `animate-pulse` divs instead of spinners. Modern UX signal.
8. **Soft Delete** — `is_deleted` flag instead of `DELETE FROM`. Shows data safety awareness.

---

## Open Questions

> [!NOTE]
> These choices are flexible — pick what fits your comfort level.

1. **Auth**: The assessment says "basic auth or skip it." Recommend skipping for MVP — focus energy on features and polish.
2. **Real-time**: Auto-refresh every 30s vs WebSocket? Recommend simple polling with `setInterval` — simpler and sufficient.
3. **Dark Mode**: Would add ~2h. Recommend skipping unless Day 3 has spare time.

---

## Verification Plan

### Automated
```bash
# Backend
cd backend && pytest -v --tb=short

# Lint
ruff check app/
```

### Manual
1. Create 5+ tickets with varying priorities and statuses
2. Search by name, email, ticket ID, subject — verify results
3. Filter by each status tab — verify correct filtering
4. Update status and add notes — verify persistence
5. Check pagination with 20+ tickets
6. Verify mobile responsiveness at 375px width
7. Test XSS: enter `<script>alert(1)</script>` as customer name — verify it's stripped
8. Verify deployed URLs work end-to-end
