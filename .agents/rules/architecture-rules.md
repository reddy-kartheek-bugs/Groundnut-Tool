---
trigger: always_on
---

# Architecture Rules

## Architecture

Use one Next.js application.

Architecture:

Browser
→ Next.js App
→ Server Actions / Domain Logic
→ Prisma
→ PostgreSQL

Do not introduce unnecessary separate frontend/backend applications.

Do not introduce microservices for MVP requirements.

## Stack

Preferred stack:

- Next.js
- TypeScript
- App Router
- Tailwind CSS
- PostgreSQL
- Prisma
- Server Actions

## Folder Structure

Use:

app/
components/
modules/
lib/
prisma/
docs/
.agents/

Domain modules may include:

- procurement
- inventory
- processing
- sales
- workforce
- finance
- tasks
- reporting
- contacts

## Domain Boundaries

Business mutations should occur through controlled server-side domain logic.

The browser/UI must not directly write to PostgreSQL.

Financial and inventory mutations must use server-side validation.

## Transactional Operations

Use database transactions for operations where multiple related records must remain consistent.

Examples:

- Purchase creation and stock creation
- Purchase payment and balance changes
- Sale creation and stock reduction
- Sale payment and receivable updates
- Processing and stock movement
- Stock movement
- Stock adjustment
- External mill payable creation
- Related expense creation

## Inventory Integrity

Inventory quantity must never become negative.

Use atomic/conditional database operations where concurrent stock changes are possible.

Do not rely only on frontend validation.

## Financial Integrity

Balances should be derived from source transaction/payment data where possible.

Do not rely on stale cached totals when accurate aggregation is practical.

Historical payments must remain additive.

## Traceability

Maintain relationships necessary for:

Purchase
→ Raw Stock
→ Processing
→ Processing Output
→ Sale

Formal business batch numbers are not required.

Internal database identifiers are acceptable for technical traceability.

## Stock Movement

Stock movements must preserve:

- Source
- Destination
- Quantity
- Date/time
- Reason/reference
- User

A movement must not accidentally create or destroy stock.

## Roles

The application must implement server-side authorization.

ADMIN and DATA_ENTRY are distinct roles.

Do not rely on hiding navigation items for authorization.

## Authentication

Protected routes and server actions require authentication.

Authentication configuration must fail safely if required production secrets are missing.

Session invalidation requirements must be respected.

## Database

Use PostgreSQL through Prisma.

Do not reset, truncate or destroy the live business database during testing.

Do not assume a separate test database exists.

## Existing Data

Existing real business data must be preserved.

Schema changes must be backward-conscious.

Do not perform destructive migrations without explicit approval.

## Performance

Use appropriate indexes for:

- Contacts
- Purchases
- Purchase payments
- Sales
- Sale payments
- Stock
- Processing
- Processing outputs
- Expenses
- Workers
- Tasks
- Payment allocation relationships

Avoid unnecessary repeated database queries.

## Read vs Write Separation

Read-only queries must not mutate the database.

Do not trigger side effects from pages or queries that are expected to only read data.

## Architecture Priority

Business requirements take priority over architectural convenience.

Do not change business behavior merely because a different data model is easier to implement.

If an architectural change is required to correctly implement a confirmed business rule, make the architecture support the business rule.