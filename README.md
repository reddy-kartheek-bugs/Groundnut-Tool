# Groundnut Business OS

A production-ready **Next.js (App Router)** and **PostgreSQL (Prisma)** operations platform built specifically for **groundnut trading, procurement, milling/processing, godown inventory, credit management, and B2B distribution**.

> **Authoritative Business Spec:** Domain rules and accounting behavior are documented in [`docs/confirmed-business-rules.md`](docs/confirmed-business-rules.md).

---

## Core Workflows & Capabilities

- **Procurement & Sourcing Intelligence (`/purchases`)**
  - Supports **Direct Farmer**, **Broker**, and **Other Trader** channels, plus multi-farmer **Procurement Trips** (`/purchases/trips`).
  - **Physical Bag-Wise Weighment:** Records individual scale bag weights (`PhysicalBag`) alongside actual KG (source of truth) and derived standard reference bag equivalents (`Actual KG / ReferenceBagWeightKg`).
  - **100g Pod Sample Testing:** Tracks raw pod sample weight and extracted kernel weight (`kernelPercentage`) for historical farmer and village quality analytics (`/purchases/farmers`, `/purchases/villages`).
  - **Trip Cost & 1-Click Hamali Settlement:** Separates groundnut purchase payables from trip operating costs (vehicle rental with `fuelIncluded`/`driverIncluded` toggles, fuel, driver, loading wages) and settles hamali crew wages atomically into both `ExpensePayment` and `WorkerPayment`.

- **KG-First Godown Inventory & Varieties Catalog (`/stock`, `/settings/varieties`)**
  - **Actual KG** is the authoritative unit everywhere, with per-lot reference bag weight preservation (`40kg`, `42kg`, `43kg`, `45kg` on raw lots up to processing; standardized `50kg` on processed kernels).
  - Atomic non-negative stock deductions, inter-godown `StockMovement` logs, and `ADMIN`-only audited `StockAdjustment` entries.
  - Configurable **Market Price** ranges (`RAW`, `PROCESSED`, `HUSK`) for unrealized inventory valuation without mixing estimates into realized profit.

- **Milling & Processing (`/processing`)**
  - Records actual raw input against multiple graded kernel outputs and optional by-products.
  - Enforces strict **Mill Husk Ownership Rules**:
    - `OWN_MILL`: Business keeps kernels and `HUSK` stock.
    - `MONTHLY_RENTED_MILL` & `EXTERNAL_MILL`: Mill operator retains the husk; husk stock is strictly rejected for business inventory.

- **Sales, Credit Allocation, Returns & Digital Statements (`/sales`, `/money`)**
  - Multi-item **Raw** and **Processed** sales with customer credit tracking and historical additive payments (`CASH`, `UPI`, `BANK_TRANSFER`).
  - **Oldest-First Payment Allocation** by default with `ADMIN`-only manual allocation overrides.
  - **Sales Returns:** Admin explicitly chooses the destination storage room, quality, and size grade; returned value automatically deducts from net billable totals and receivables.
  - **Shareable Digital Statements (`/p/statement/[token]`):** Read-only ledger statements with 90-day expiring tokens and dynamic **UPI QR codes / payment links**.

- **Operating Expenses, Workforce & Tasks (`/expenses`, `/workers`, `/tasks`)**
  - Tracks incurred vs. paid vs. due expenses (`UNPAID`, `PARTIAL`, `PAID`) with `ExpensePayment` ledgers.
  - Supports **Daily** and **Monthly** workers with wage, salary, and advance history.
  - Automated and manual payment follow-up tasks synced with promised payment dates.

- **Reports & CSV Exports (`/reports`, `/api/reports/export`)**
  - 6 business domains covering **20 operational and financial reports** (Profit & Margins, Purchase-to-Sale Traceability, Procurement Trips, Farmer/Village Analytics, Sales, Receivables, Stock Registers, Processing, Payables, and Cashflow).
  - `ADMIN`-only RFC 4180 CSV export with formula-injection protection and UTF-8 BOM.

- **Alerts & Installable PWA Web Push (`/alerts`, `/settings/notifications`)**
  - In-app alert center + standards-based Web Push (`public/sw.js`) for overdue receivables/payables, expenses, pending tasks, planned processing runs, and per-tenant low-stock thresholds.
  - Cron sync endpoint (`/api/cron/alerts`) secured by Bearer token authorization.

- **Read-Only AI Business Assistant (`/assistant`)**
  - Powered by a decoupled `LLMProvider` (`gemini` via `@google/genai` defaulting to `gemini-2.5-flash`, `openai`, or offline `mock` mode).
  - Executes **20 approved read-only tools** (7 operational tools for `DATA_ENTRY`, all 20 including financial/profit tools for `ADMIN`) backed by existing domain queries, sliding-window rate limiting, and `AuditLog` (`AI_QUERY`) recording.

- **Multi-Tenancy, RBAC & Localization**
  - Business workspace isolation across all tenant data, server-side `ADMIN` / `DATA_ENTRY` authorization, Platform Admin workspace management (`/platform-admin`), and an immutable `AuditLog` (`/audit`).
  - Full 4-language UI support: **English (`en`)**, **Telugu (`te`)**, **Kannada (`kn`)**, and **Gujarati (`gu`)**.

---

## Tech Stack

- **Framework:** Next.js `16.5` (App Router, Server Actions, Turbopack, React Compiler)
- **Language & UI:** TypeScript `5`, React `19`, Tailwind CSS `4`, `lucide-react`
- **Database & ORM:** PostgreSQL (Neon compatible) + Prisma `6`
- **Auth & Validation:** `jose` (HS256 HTTP-only session cookies + `tokenVersion` revocation), `bcryptjs`, `zod`
- **Integrations:** `@google/genai`, `web-push`, `qrcode.react`, `react-markdown`

---

## Project Structure

```text
app/
  (auth)/                 # Login, password reset, tenant invitation acceptance
  (dashboard)/            # Authenticated operational, financial, reporting, and admin routes
  api/
    cron/alerts/          # Bearer-protected scheduled alert synchronization endpoint
    reports/export/       # Admin-only RFC 4180 CSV export route
  p/statement/[token]/    # Public expiring customer/supplier digital statement + UPI QR
components/               # Shared UI components (navigation shell, PWA, share cards, AI widget)
modules/                  # Server Actions, domain rules, queries, alerts, AI tools, audit logging
lib/                      # Auth, Prisma DB client, tenant context & ownership helpers, i18n, rate limiter
prisma/                   # schema.prisma and database seed script
docs/                     # PRD, architecture, flowcharts, and confirmed-business-rules.md
public/                   # PWA manifest, service worker (sw.js), offline fallback, and icons
scripts/                  # Verification and migration utility scripts
```

---

## Prerequisites

- **Node.js** `20.9` or newer
- **Git**
- A **PostgreSQL** database (e.g., [Neon](https://neon.tech/))

---

## Local Setup

1. **Clone the repository and install dependencies:**

   ```bash
   git clone <repository-url>
   cd Groundnut-Tool
   npm install
   ```

2. **Create `.env` in the project root** (already gitignored — never commit `.env` files):

   ```env
   # Required
   DATABASE_URL="postgresql://user:password@endpoint.neon.tech/neondb?sslmode=require"
   JWT_SECRET="replace-with-a-random-32-plus-character-secret"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"

   # Required in production for /api/cron/alerts
   CRON_SECRET="replace-with-a-random-hex-secret"

   # Web Push VAPID keys (optional locally; recommended in production env vars)
   VAPID_PUBLIC_KEY=""
   VAPID_PRIVATE_KEY=""
   VAPID_SUBJECT="mailto:support@yourdomain.com"

   # Optional: AI Assistant ('mock' | 'gemini' | 'openai'; defaults to 'mock' if no key is set)
   AI_PROVIDER="mock"
   GEMINI_API_KEY=""
   GEMINI_MODEL="gemini-2.5-flash"
   ```

   See [`.env.example`](.env.example) for additional optional AI configuration variables (`OPENAI_API_KEY`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`, `AI_TEMPERATURE`, `AI_MAX_TOKENS`).

3. **Generate Prisma Client and start the development server:**

   ```bash
   npm run db:generate
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

> **Existing / Live Databases:** If `DATABASE_URL` points to an existing database, your data is available immediately after `npm run db:generate`. **Never** run `npm run db:push` or `npm run db:seed` against a live database unless you intentionally intend to apply schema changes.

---

## First-Time Database Setup (Empty Database Only)

For a brand-new, empty PostgreSQL database:

```bash
npm run db:generate
npm run db:push
SEED_ADMIN_PASSWORD="YourStrongPassword123!" npm run db:seed
```

`SEED_ADMIN_PASSWORD` (minimum 12 characters) is required when seeding a new admin account (`admin@groundnut.com`). Update or create accounts afterward under **Settings → Users**.

To generate VAPID keys for Web Push notifications:

```bash
npx web-push generate-vapid-keys
```

---

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Next.js development server |
| `npm run build` | Build the optimized production bundle |
| `npm run start` | Start the built Next.js production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript static checks (`tsc --noEmit`) |
| `npm run db:generate` | Regenerate Prisma Client (`prisma generate`) |
| `npm run db:push` | Push Prisma schema changes to the target database |
| `npm run db:seed` | Seed demo data into an empty database (`SEED_ADMIN_PASSWORD` required) |

---

## Security & Operational Notes

- **Secrets:** Never commit `.env`, database URLs, `JWT_SECRET`, `CRON_SECRET`, `VAPID_PRIVATE_KEY`, or AI API keys. `JWT_SECRET` and `CRON_SECRET` fail closed in production if missing.
- **Session Revocation & Rate Limiting:** Password resets, role changes, account deactivation, and logouts increment `User.tokenVersion` to invalidate existing JWTs server-side. Login attempts are rate-limited per IP + email both in-memory and across server instances via `AuditLog`.
- **Cron Endpoint:** `/api/cron/alerts` requires `Authorization: Bearer <CRON_SECRET>` (query string tokens are rejected).
- **Multi-Tenancy & Authorization:** All tenant queries, AI tools, report dropdowns, mutations, and foreign-key references enforce workspace scoping (`tenantId`) and server-side role verification (`ADMIN` vs `DATA_ENTRY`).
