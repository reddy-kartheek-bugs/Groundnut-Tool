**System & Product Architecture**

Groundnut Business SaaS — Procurement, Processing, Inventory & Credit Platform

*Companion to the MVP Design Document — how the system is built, not just what it does*

Document: System / Product Architecture, Version 1.0

Depends on: Groundnut Business SaaS — MVP Design Document (database, screens, scope)

Date: September 2026

# 0. Purpose of This Document

The MVP Design Document defines what the system does — the workflow, the database schema, the screens and the MVP scope. This document defines how the system is built: the layers, components, data flow, deployment model, and the non-functional requirements (offline tolerance, security, scalability) that matter for a small team running this in the field, often from a phone, sometimes from a village with weak connectivity.

Read this alongside the MVP Design Document, not instead of it — entity and field details live there; this document assumes that schema and focuses on structure.

# 1. Architecture Goals & Principles

- Simple over clever: one deployable app, one database, no microservices — appropriate for one business, a handful of users, and a solo/small dev team.

- Mobile-first, field-tolerant: procurement happens in villages with unreliable network; the architecture should degrade gracefully rather than block work.

- Traceable by default: every stock movement, payment and processing step is written as its own record (Section 3 of the MVP doc) so history is never overwritten, only added to.

- Grows into multi-tenant without a rewrite: single-business today, but table and module boundaries are chosen so a tenant/business_id can be added later without restructuring (Section 10).

- Boring technology: every layer uses well-understood, widely supported tools — optimizing for one person being able to build, run and debug the whole system.

# 2. High-Level Architecture

A single Next.js application serves both the UI and the backend logic, backed by one PostgreSQL database. There is no separate backend service in V1.

```
┌─────────────────────────┐
                         │        Owner's Phone     │
                         │      (mobile browser)    │
                         └────────────┬──────────────┘
                                      │ HTTPS
                         ┌────────────▼──────────────┐
                         │        Next.js App         │
                         │  ┌───────────────────────┐ │
                         │  │   UI Pages / Screens   │ │
                         │  │  (React components)    │ │
                         │  └───────────┬───────────┘ │
                         │              │ calls        │
                         │  ┌───────────▼───────────┐ │
                         │  │  Server Actions / API  │ │
                         │  │   (business logic)     │ │
                         │  └───────────┬───────────┘ │
                         │              │ Prisma       │
                         └──────────────┼──────────────┘
                                        │
                         ┌──────────────▼──────────────┐
                         │        PostgreSQL             │
                         │   (contacts, purchases,       │
                         │   stock, sales, tasks, ...)   │
                         └────────────────────────────┘
```

Three layers, in one deployable unit:

- Presentation layer — React screens described in Section 4 of the MVP doc (Dashboard, Purchases, Stock, Sales, Money, Workers, Tasks, Reports).

- Application layer — server actions grouped by business domain, enforcing rules like ‘equivalent_bags is always derived, never entered directly’ and ‘a payment can never exceed the remaining due amount’.

- Data layer — PostgreSQL, accessed only through Prisma, matching the schema in Section 3 of the MVP doc.

# 3. Component Architecture

The application layer is organized into domain modules that mirror the database entities, so a developer working on one part of the business logic never has to reason about the whole system at once.

| **Module** | **Owns** | **Key rules it enforces** |
| --- | --- | --- |
| Contacts | contacts | One record per real party; contact_type can be upgraded to BOTH. |
| Procurement | purchases, purchase_payments, procurement_trips, procurement_trip_workers | equivalent_bags = total_weight_kg ÷ reference_bag_weight_kg; amount_due auto-recalculates on every payment. |
| Inventory | storage_locations, stock | Stock quantity can never go negative; every stock row keeps a source reference. |
| Processing | processing, processing_outputs | Sum of output quantities + loss should reconcile against input quantity; completing a run writes new Stock rows automatically. |
| Sales | sales, sale_items, sale_payments | Same due/paid logic as Procurement, mirrored for the receivable side. |
| Workforce | workers, worker_payments | Daily vs monthly wage logic; running balance owed to each worker. |
| Finance | expenses, and read-only aggregation across Procurement/Sales/Workforce | Powers the Money screens and Profit report; never writes to other modules' tables directly. |
| Tasks | tasks | Auto-creates follow-up tasks (e.g. a sale with amount_due > 0 gets a Collect Payment task). |
| Reporting | read-only queries across all modules | No business rules — aggregation and presentation only. |

Each module exposes a small set of server actions (e.g. createPurchase, recordPurchasePayment, startProcessingRun, completeProcessingRun) that are the only way the rest of the app touches that module's tables. UI screens call these actions; they never write to the database directly.

# 4. Data Flow: Key Scenarios

## 4.1 Recording a Purchase

```
Owner fills New Purchase form (weight in kg, rate)
        │
        ▼
createPurchase(server action)
        │  1. equivalent_bags = weight_kg / reference_bag_weight_kg
        │  2. total_amount = equivalent_bags * rate_per_bag
        │  3. insert into purchases
        │  4. if trip selected: link procurement_trip_id
        │  5. insert Stock row (status = RAW)
        │  6. if amount_due > 0: insert Task (PAY_SUPPLIER)
        ▼
Dashboard + Stock + Money screens update on next load
```

## 4.2 Processing Run

```
Owner selects Stock (raw) + mill type -> startProcessingRun
        │  insert processing (status = IN_PROGRESS)
        ▼
Owner records outputs -> completeProcessingRun
        │  1. insert processing_outputs (per grade + loss)
        │  2. insert new Stock rows (status = PROCESSED)
        │  3. reduce/close the source raw Stock row
        │  4. if EXTERNAL mill: processing_cost -> Expenses/Finance
        ▼
Stock screen shows updated Grade A / B / C quantities
```

## 4.3 Sale with Partial Payment

```
Owner creates Sale (one or more sale_items, by grade)
        │  1. reduce Stock (PROCESSED) for each item
        │  2. total_amount = sum(sale_items.amount)
        ▼
recordSalePayment (may repeat over time)
        │  amount_received += payment; amount_due recalculated
        │  if amount_due > 0 and no future task exists:
        │      insert Task (COLLECT_PAYMENT, due_date)
        ▼
Dashboard 'Payment Follow-ups' shows it once due_date is near
```

# 5. Authentication & Security Architecture

## 5.1 V1 Authentication

- Email/password login, single business, a small number of user accounts (owner + maybe one or two trusted staff).

- Sessions handled via Next.js-native session/cookie mechanism (e.g. NextAuth/Auth.js with the Credentials provider) — no need for a third-party identity provider at this stage.

- Every server action checks that a valid session exists before touching the database; there is no unauthenticated write path.

## 5.2 Authorization

- V1: a single role is sufficient (‘Owner/Staff’) since the whole team is trusted.

- Structure the permission check as a function from the start (e.g. canEditPurchase(user)) even if it always returns true today — this avoids a rewrite when a second role (e.g. read-only accountant) is needed later.

## 5.3 Data Protection

- All traffic over HTTPS (handled automatically by the hosting platform).

- Database credentials and secrets kept in environment variables, never in source control.

- Regular automated database backups (daily snapshot at minimum) — this is financial and stock data; losing it is not acceptable.

- No customer-facing data exposure in V1 — all screens are behind login.

# 6. Non-Functional Requirements

## 6.1 Connectivity & Offline Tolerance

This is the most field-specific requirement: procurement happens in villages where network access can be weak or intermittent.

- The New Purchase / weighment screen should work as a simple, lightweight form that submits quickly on a poor connection, and clearly shows a pending/failed state rather than silently losing data.

- V1: keep this simple — clear error messages and a retry button are enough; do not build full offline-sync in V1 (explicitly deferred, see Section 5.2 of the MVP doc).

- V2 candidate: local draft storage in the browser so a half-filled purchase form survives a dropped connection until it can be submitted.

## 6.2 Performance

- Expected data volume is modest (one business, hundreds of transactions per month) — no special performance engineering is needed in V1 beyond normal indexing (see Section 6.5).

- Dashboard queries (today's tasks, amounts due) should be fast; pre-aggregate only if real usage shows it's needed — don't optimize prematurely.

## 6.3 Usability

- Mobile-first layouts; large tap targets; minimal typing (pickers/search for contacts and stock rather than free text where possible).

- Business language throughout (‘To Receive’, ‘To Pay’, ‘Patti’) rather than generic ERP/accounting terms.

## 6.4 Reliability

- Financial writes (payments, purchase/sale totals) happen inside database transactions so a partial failure never leaves amount_due out of sync with recorded payments.

## 6.5 Data Integrity

- Foreign keys enforced at the database level (Prisma + PostgreSQL), not just in application code.

- Indexes on frequently filtered/sorted columns: purchases.supplier_id, purchases.payment_status, sales.customer_id, sales.payment_status, tasks.due_date, tasks.status, stock.storage_location_id.

- Monetary and weight fields use fixed-precision numeric types (never floating point) to avoid rounding drift in totals.

# 7. Deployment Architecture

```
Developer                GitHub                 Vercel
  ┌─────────┐   push    ┌──────────┐  auto-deploy ┌──────────────┐
  │  git push │ ───────▶ │   repo    │ ───────────▶ │  Next.js app  │
  └─────────┘           └──────────┘              │  (Production) │
                                                   └──────┬───────┘
                                                          │
                                              Prisma over  │  TLS
                                                          ▼
                                            ┌───────────────────────┐
                                            │  Managed PostgreSQL     │
                                            │  (Supabase / Neon /     │
                                            │   Railway)              │
                                            │  + daily backups        │
                                            └───────────────────────┘
```

## 7.1 Environments

| **Environment** | **Purpose** |
| --- | --- |
| Local | Developer's machine; local or a free-tier cloud Postgres instance; used while building each phase. |
| Preview | Automatic preview deployment per pull request (Vercel default) — lets changes be checked before they reach the owner. |
| Production | The real business data — what the owner uses daily; deploys only from the main branch. |

## 7.2 CI/CD

- Push to main → Vercel builds and deploys automatically; Prisma migrations run as part of the deploy step.

- Keep it lightweight in V1: a build step (type-check + build) is enough gatekeeping for a small solo-developed app; add automated tests as the codebase grows.

# 8. Project Structure

A suggested Next.js App Router layout, with folders matching the modules in Section 3 so the codebase mirrors the business domains, not generic technical layers.

```
app/
  (dashboard)/page.tsx           Dashboard
  purchases/
    page.tsx                     All Purchases
    new/page.tsx                 New Purchase
    [id]/page.tsx                Purchase detail
    trips/page.tsx                Procurement Trips
  stock/
    page.tsx                     Current Stock
    rooms/page.tsx                Storage Rooms
    processing/page.tsx           Processing runs
  sales/                         (mirrors purchases/)
  money/
    receivables/page.tsx
    payables/page.tsx
    payments/page.tsx
  workers/page.tsx
  tasks/page.tsx                 Tasks / Calendar
  reports/page.tsx
 
modules/                          <- application layer
  procurement/  (actions.ts, queries.ts, rules.ts)
  inventory/
  processing/
  sales/
  workforce/
  finance/
  tasks/
 
prisma/
  schema.prisma                   <- Section 3 of MVP doc, as code
  migrations/
 
lib/                              shared helpers (auth, db client, formatting)
```

# 9. External Integrations (Current & Future)

| **Integration** | **Status** | **Notes** |
| --- | --- | --- |
| SMS / WhatsApp reminders | Future (V2+) | Auto-notify customers of due payments, or notify owner of overdue tasks. |
| Payment gateway / UPI deep-link | Future | Generate a payable UPI link for a customer instead of only recording cash/UPI/bank manually. |
| SMS-based weighment entry | Future | For very low-connectivity village visits, allow a structured SMS to create a draft purchase. |
| Accounting/GST export | Future (V3) | Export purchases/sales in a format usable by an accountant, once formal compliance is needed. |
| AI query layer | Future (V5) | Reads from the same database (Section 8 of the MVP doc) — no separate data store needed. |

None of these are required for V1; they are listed here so the module boundaries in Section 3 are chosen to accommodate them later without restructuring core tables.

# 10. Path to Multi-Tenant SaaS (Post-MVP)

The long-term goal (Section 8 of the MVP doc) is offering this to other groundnut/oilseed traders and processors. The architecture below is chosen specifically so this transition does not require a rewrite.

## 10.1 What Changes

- Add a business_id column to every table (contacts, purchases, stock, sales, etc.) and a businesses table (name, settings such as reference_bag_weight).

- Every server action and query gets scoped by the logged-in user's business_id — a single shared middleware/helper enforces this, rather than each module remembering to filter.

- Settings that are currently hardcoded assumptions (43 kg reference weight, grade names) move fully into per-business Settings, as already planned in Section 4.1 of the MVP doc.

## 10.2 What Does Not Change

- The core schema from Section 3 of the MVP doc stays the same shape — only a tenant key is added.

- The module boundaries in Section 3 of this document stay the same.

- No move to microservices is needed at this scale — row-level multi-tenancy on the same PostgreSQL database is sufficient until the product has many dozens of business customers.

## 10.3 New Concerns at That Stage

- Subscription billing (Stripe or a local equivalent).

- Per-business data isolation testing — verifying no query can ever cross business_id boundaries.

- Onboarding flow for a brand-new business (create business, invite users, configure settings).

# 11. Monitoring, Logging & Error Handling

- Application errors captured centrally (e.g. Vercel's built-in logging, or a lightweight error-tracking tool) — enough to know when a form submission failed, without building a full observability stack.

- Every server action that fails should surface a clear, business-language error to the owner (‘Could not save payment — please try again’), never a raw stack trace.

- Critical financial actions (recording a payment, completing a processing run) are logged with enough detail (who, when, what changed) to investigate a discrepancy later.

- Database backups (Section 5.3) are the real safety net — monitoring exists to catch problems early, backups exist so nothing is ever unrecoverable.

# 12. Summary

One Next.js application, one PostgreSQL database, seven business-domain modules, and a deployment pipeline simple enough for one developer to run end-to-end. Every design choice here — the single deployable unit, the module boundaries mirroring the database entities, the deferred offline-sync and multi-tenancy — optimizes for shipping a working V1 quickly while leaving a clear, low-cost path to the V2–V6 roadmap in the MVP Design Document.

Next step: turn Section 3 of the MVP Design Document into prisma/schema.prisma, then build Phase 1 (Section 6.3 of this document) — Auth, app shell, and the Contacts module.

*End of document — Version 1.0*