---
trigger: always_on
---

# Groundnut SaaS Architecture Rules

## 1. Technology Stack

Use:

- Next.js
- TypeScript
- App Router
- Server Actions
- Tailwind CSS
- PostgreSQL
- Prisma

Do not introduce a separate backend service for V1.

Do not introduce microservices.

Do not replace the stack without explicit approval.

## 2. Architecture

Use three logical layers:

Presentation
→ Application
→ Data

Presentation:
React/Next.js screens.

Application:
Domain modules and server actions.

Data:
PostgreSQL accessed through Prisma.

## 3. Database Access

UI components must NEVER directly write to Prisma.

UI screens call server actions.

Server actions call domain/application logic.

Domain modules own their database tables.

Prisma is the only database access mechanism.

## 4. Domain Modules

Keep business logic separated by domain.

Expected modules:

modules/
├── procurement/
├── inventory/
├── processing/
├── sales/
├── workforce/
├── finance/
├── tasks/
└── reporting/

Each module should contain appropriate files such as:

actions.ts
queries.ts
rules.ts

Do not put all business logic into page.tsx files.

## 5. Module Ownership

Contacts owns contacts.

Procurement owns:

- purchases
- purchase_payments
- procurement_trips
- procurement_trip_workers

Inventory owns:

- storage_locations
- stock

Processing owns:

- processing
- processing_outputs

Sales owns:

- sales
- sale_items
- sale_payments

Workforce owns:

- workers
- worker_payments

Finance owns:

- expenses
- read-only financial aggregation

Tasks owns:

- tasks

Reporting performs read-only aggregation.

## 6. Transactions

Use Prisma database transactions for critical operations.

Especially:

- recording payments
- completing processing
- stock deductions
- sales
- purchases
- operations affecting financial balances

A failed transaction must not leave partial data.

## 7. Traceability

Financial and stock history must be additive.

Do not silently overwrite historical transactions.

Payments are records.

Stock movements should preserve enough information to determine what happened.

## 8. Data Types

Money:

Use fixed precision Decimal/Numeric.

Weight:

Use fixed precision Decimal/Numeric.

Never use JavaScript floating point as the authoritative value for financial calculations.

Do not use Float for money or weight.

## 9. Indexing

Add appropriate indexes for frequently queried fields.

At minimum consider:

- supplier_id
- customer_id
- payment_status
- due_date
- task status
- storage_location_id

Do not prematurely introduce complicated database optimization.

## 10. Future Multi-Tenancy

V1 is single-tenant.

Do not implement multi-tenancy now.

However, avoid architecture decisions that make future business_id support unnecessarily difficult.

Do not build subscription billing in V1.
