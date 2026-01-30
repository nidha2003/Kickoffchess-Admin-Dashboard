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
