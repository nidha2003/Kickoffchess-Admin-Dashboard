# Invoice Generator & Academy Manager - AI Agent Guide

## Project Overview
This is a **Next.js 16** application built with **React 19**, **Tailwind CSS 4**, and **Zustand** for state management. It serves as an Invoice Generator and Student Management System for a Chess Academy.

**Key capabilities:**
- **Invoicing:** Create, edit, and print A4 invoices.
- **Payslips:** Generate employee payslips.
- **Reporting:** Automated Lichess performance reports for students.
- **Customers & Employees:** CRUD operations for managing academy data.

## Tech Stack
- **Framework:** Next.js 16.1.6 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4, Lucide React (Icons)
- **State Management:** Zustand (`src/store/index.ts`)
- **Forms:** React Hook Form + Zod
- **Utilities:** `date-fns`, `uuid`, `clsx`, `tailwind-merge`
- **Charts:** QuickChart.io (via `img` tags for PDF friendliness) + CSS-based charts

## Project Structure
```
src/
├── app/                  # Next.js App Router pages
│   ├── customers/        # Customer CRUD
│   ├── employees/        # Employee CRUD
│   ├── invoices/         # Invoice Generator
│   ├── payslips/         # Payslip Generator
│   ├── reports/          # Lichess Progress Reports
│   └── settings/         # Company details config
├── components/           # Shared UI components
│   ├── layout/           # AppShell, Sidebar
│   └── ui/               # Button, Card, Input (Shadcn-like)
├── features/             # Business logic & complex components
│   ├── invoice/          # Invoice templates & forms
│   ├── payslip/          # Payslip templates
│   └── reports/          # Report generators
├── lib/                  # Utilities & API services
│   ├── lichess.ts        # Lichess API integration
│   └── utils.ts          # Helper functions
├── store/                # Global State (Zustand)
│   └── index.ts          # Main store implementation
└── types/                # TypeScript interfaces
    └── index.ts          # Core models (Customer, Invoice, etc.)
```

## Business Logic Rules

### 1. Invoicing Logic
- **Reference:** `src/types/index.ts` (Invoice interface)
- **Calculations:**
  - `Subtotal` = Sum of (Item Price * Quantity)
  - `Tax` = Subtotal * (Tax Rate / 100)
  - `Total` = Subtotal + Tax
- **Workflow:** Invoices are created in `src/app/invoices/page.tsx`. Data is stored in `useAppStore`.
- **Printing:** The `InvoiceTemplate` component is designed to fit strictly on an **A4 page** when printed.

### 2. Payroll (Payslips)
- **Reference:** `src/features/payslip/PayslipTemplate.tsx`
- **Calculations:**
  - `Gross Pay` = Sum of Earnings
  - `Total Deductions` = Sum of Deductions
  - `Net Pay` = Gross Pay - Total Deductions
- **Output:** Generates a professional payslip layout.

### 3. Student Performance Reporting
- **Core Feature:** Automated assessment of a student's chess progress using Lichess data.
- **Logic Location:** `src/features/reports/LichessReportGenerator.tsx`
- **Metrics Calculation:**
  - **Win Rate:** `(Wins / Total Games) * 100`
  - **Strengths:** Derived from Blitz vs Rapid rating comparisons.
  - **Mock Data:** Currently, historical rating data is mocked for demonstration (see lines 80-90 in generator). *Requirement: Replace with actual History API in production.*
- **Batch Processing:** Can generate reports for "All Students" sequentially with a 2-second rate-limit delay between each.

## API Integration Details

### Lichess API Service
- **File:** `src/lib/lichess.ts`
- **Base URL:** `https://lichess.org/api`
- **Authentication:** None required for public profile data.
- **Endpoints Used:**
  1.  **Get Profile:** `GET /user/{username}`
      - *Purpose:* Fetch current ratings (Blitz, Rapid, Classical), ID, and bio.
  2.  **Get Games:** `GET /games/user/{username}`
      - *Params:* `max=100`, `perfType=blitz,rapid,classical`
      - *Format:* NDJSON (Newlines Delimited JSON). The service parses this text response manually.
  3.  **Get Rating History:** `GET /user/{username}/rating-history` (Planned/Stubbed)
- **Rate Limiting:** Implements a retry mechanism (max 3 retries) with exponential backoff if `429 Too Many Requests` is encountered.

## Project Requirements
1.  **Offline-First / Local Storage:**
    - All data (Customers, Invoices, Settings) must persist in the browser.
    - **Implementation:** Zustand `persist` middleware using `idb-keyval` (IndexedDB wrapping).
    - **Implication:** Clearing browser cache wipes data. No backend database exists.

2.  **Print-Perfect Layouts:**
    - **Critical Requirement:** Invoices and Reports must print to PDF without layout shifts.
    - **Constraint:** Use standard CSS `cm` or `mm` units for containers (e.g., `max-w-[210mm]`).
    - **Constraint:** Avoid complex JS charting libraries that canvas-render. Use **QuickChart.io** (images) or **CSS-based charts** for print reliability.

3.  **Zero-Config Deployment:**
    - The app is designed to run locally (`npm run dev`) or on Vercel without complex backend setup.

## Key Workflows for AI Agents

### 1. Modifying the Invoice Template
- **File:** `src/features/invoice/InvoiceTemplate.tsx`
- **Layout:** optimized for **A4 printing**.
- **Styles:** Uses standard Tailwind classes. Avoid inline styles where possible.
- **Logic:** Renders data from `InvoiceContext` or props.

### 2. Generating Reports
- **File:** `src/features/reports/LichessReportGenerator.tsx`
- **Process:** Fetches data via `LichessService`, calculates metrics, pushes to Global Store.
- **Visuals:** `src/app/reports/[id]/page.tsx` handles the view/print layout (2-Page Premium Design).

### 3. State Management
- **File:** `src/store/index.ts`
- **Usage:**
  ```tsx
  const { customers, addCustomer } = useAppStore();
  ```

## Common Commands
- `npm run dev`: Start development server (Turbopack).
- `npm run build`: Production build.
- `npm run lint`: Run ESLint.

---

## Frontend Environment Configuration

The frontend uses environment variables to configure the backend API URL.

### Setup

1. **Create `.env` file** in the project root:
   ```bash
   cp .env.example .env
   ```

2. **Configure the API URL**:
   
   **For Local Development:**
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
   ```

   **For Production (Deployed Backend):**
   ```env
   NEXT_PUBLIC_API_URL=https://kickoffchess-admin-dashboard.onrender.com/api/v1
   ```

3. **Restart the dev server** after changing environment variables:
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

### Authentication

- **Login Passcode:** `2441794`
- **Session Duration:** 10 minutes of inactivity before auto-logout
- **Manual Logout:** Available via the logout button in the sidebar

---

## Backend Setup & Running Locally

The backend is a **Go API** with **PostgreSQL** database integration, providing RESTful endpoints for customers and invoices.

### Prerequisites
- **Go** 1.21+ ([Install Go](https://go.dev/doc/install))
- **PostgreSQL** 14+ ([Install PostgreSQL](https://www.postgresql.org/download/))
- **Git** (for cloning)

### 1. Database Setup

#### Create PostgreSQL Database
```bash
# Login to PostgreSQL
psql -U postgres

# Create database (if it doesn't exist)
CREATE DATABASE invoice_generator;

# Exit psql
\q
```

#### Configure Environment Variables
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

3. Update `.env` with your database credentials:
   ```env
   PORT=8080
   ENV=development
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/invoice_generator?sslmode=disable
   JWKS_URL=https://your-auth-provider.com/.well-known/jwks.json
   CLIENT_URL=http://localhost:3000
   ```

   **Important:** Replace `YOUR_PASSWORD` with your PostgreSQL password. Special characters in the password must be URL-encoded.

### 2. Install Dependencies & Generate Database Code

```bash
# Install Go dependencies
go mod tidy

# Install sqlc for database code generation (if not already installed)
go install github.com/sqlc-dev/sqlc/cmd/sqlc@latest

# Generate database access code
sqlc generate
```

### 3. Run Database Migrations

```bash
# Apply database schema
go run cmd/migrate/main.go

# Seed initial data (creates a dev academy and sample customer)
go run cmd/seed/main.go
```

Expected output:
```
Migration applied successfully!
Seeding completed successfully!
```

### 4. Start the Backend Server

```bash
# Run from the backend directory
go run cmd/api/main.go
```

Expected output:
```json
{"time":"...","level":"INFO","msg":"Connected to Database"}
{"time":"...","level":"INFO","msg":"Starting server","port":"8080"}
```

The backend API will be available at: **`http://localhost:8080`**

### 5. API Endpoints

#### Base URL
```
http://localhost:8080/api/v1
```

#### Available Endpoints

##### Health Check (Unprotected)
- `GET /health` - Health check endpoint for monitoring
  - **Response (Healthy):** `{"status":"healthy","database":"connected"}` (HTTP 200)
  - **Response (Unhealthy):** `{"status":"unhealthy","database":"disconnected"}` (HTTP 503)
  - **Use Cases:** 
    - Monitoring tools (Prometheus, Datadog)
    - Load balancer health checks
    - Docker/Kubernetes health probes
    - CI/CD deployment verification

##### Protected API Endpoints (Require Authentication)
- `GET /customers` - List all customers
- `POST /customers` - Create a new customer
- `GET /customers/:id` - Get customer by ID
- `GET /invoices` - List all invoices
- `POST /invoices` - Create a new invoice
- `GET /invoices/:id` - Get invoice by ID

#### Development Mode Authentication
In development (`ENV=development`), the backend bypasses strict authentication:
- Requests with no `Authorization` header are automatically authenticated
- Requests with `Authorization: mock` are accepted
- All requests are associated with a default "Dev Academy" (UUID: `00000000-0000-0000-0000-000000000000`)

### 6. Testing the Backend

```bash
# Test health endpoint (no auth required)
curl http://localhost:8080/health

# Expected response:
# {"status":"healthy","database":"connected"}

# Test customers endpoint
curl http://localhost:8080/api/v1/customers

# Test invoices endpoint
curl http://localhost:8080/api/v1/invoices

# Expected response for customers:
# [{"id":"...","name":"John Doe","email":"john@example.com",...}]
```

### 7. Connecting Frontend to Backend

The frontend is pre-configured to connect to `http://localhost:8080/api/v1`. 

1. Start the backend (Step 4 above)
2. Start the frontend:
   ```bash
   # From project root
   npm run dev
   # or
   pnpm dev
   ```
3. Access the app at `http://localhost:3000`
4. Login with passcode: **`2441794`**

### Troubleshooting

#### Database Connection Error
```
Failed to connect to DB: connection refused
```
**Solution:** Ensure PostgreSQL is running:
```bash
# macOS (Homebrew)
brew services start postgresql

# Linux
sudo systemctl start postgresql
```

#### Migration Errors
```
relation already exists
```
**Solution:** Database schema already exists. Skip migration or reset the database:
```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE invoice_generator;"
psql -U postgres -c "CREATE DATABASE invoice_generator;"

# Re-run migrations
go run cmd/migrate/main.go
go run cmd/seed/main.go
```

#### Port Already in Use
```
bind: address already in use
```
**Solution:** Change the `PORT` in `.env` or kill the process using port 8080:
```bash
# Find process
lsof -i :8080

# Kill process
kill -9 <PID>
```

### Backend Project Structure
```
backend/
├── cmd/
│   ├── api/          # Main application entry point
│   ├── migrate/      # Database migration script
│   └── seed/         # Database seeding script
├── internal/
│   ├── api/          # HTTP handlers (customers, invoices)
│   ├── auth/         # JWT authentication middleware
│   └── db/           # Generated database code (sqlc)
├── migrations/       # SQL schema files
├── .env.example      # Environment template
└── go.mod           # Go dependencies
```

DEVELOPED BY ABDULKAREEM TPM

