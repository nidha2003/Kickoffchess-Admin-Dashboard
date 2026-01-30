# KickoffChess Backend (Go + Supabase)

This is the production-ready Go backend for the KickoffChess Academy platform, designed to replace local storage. It uses **Supabase (PostgreSQL)** for data and **Supabase Auth** for identity management.

## Prerequisites
- **Go 1.22+**: [Download](https://go.dev/dl/)
- **SQLC**: For generating type-safe DB code. [Install Guide](https://docs.sqlc.dev/en/latest/overview/install.html)
- **Supabase Project**: [Create new project](https://supabase.com)

## Setup Instructions

### 1. Database Setup
1.  Go to your Supabase ➜ SQL Editor.
2.  Copy contents of `migrations/001_initial_schema.sql` and run it.
3.  This creates the schema, RLS policies, and indexes.

### 2. Generate Go Code
Since this project uses `sqlc`, you must generate the DB interface code:
```bash
# In the backend/ directory
sqlc generate
```
This will populate `internal/db/` with Go files derived from `query.sql`.

### 3. Install Dependencies
```bash
go mod tidy
```

### 4. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your Supabase details:
```env
PORT=8080
DATABASE_URL="postgres://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres?pool_mode=session"
JWKS_URL="https://[PROJECT_REF].supabase.co/auth/v1/.well-known/jwks.json"
```
*Note: Use the "Session" connection pool string from Supabase.*

### 5. Run Server
```bash
go run cmd/api/main.go
```

## Architecture
- **Language:** Go
- **Router:** `chi`
- **ORM-ish:** `sqlc` (Generates raw SQL wrappers, no reflection overhead)
- **Auth:** JWKS Middleware verifies Supabase JWTs.
- **Security:**
  - **RLS:** Postgres enforces data isolation as defense-in-depth.
  - **Context-Aware:** `academy_id` is extracted from the user's membership and enforced in SQL queries.

## Key Directories
- `cmd/api`: Entry point (`main.go`).
- `internal/auth`: JWKS verification middleware.
- `internal/api`: HTTP Handlers (Customers, Invoices).
- `internal/db`: Generated SQL code (do not edit manually).
- `migrations`: Authority on DB Schema.

## Next Steps
- Implement `paylips` handlers.
- Add integration tests.
- Deploy to Fly.io or Render (Dockerize).
