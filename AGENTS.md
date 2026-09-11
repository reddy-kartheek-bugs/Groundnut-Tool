# Groundnut Business SaaS — Agent Instructions

## What this is

A single-tenant V1 web app that digitizes a family groundnut procurement,
processing and B2B trading business — replacing notebooks, paper "pattis"
and memory with one system for purchases, stock, processing, sales, money
owed in both directions, and daily follow-ups.

Full specs live in `docs/`. Read the relevant section before starting any
task — do not guess at schema, screens, or scope.

- `docs/PRD.md` — goals, personas, success metrics, user stories (Must/
  Should/Could), functional requirements (FR-x.x IDs), release plan, risks.
- `docs/MVP-design-doc.md` — business workflow, database schema (16
  entities, Section 3), screen-by-screen UI design (Section 4), MVP scope
  (Section 5), worked example transaction (Section 7).
- `docs/architecture-doc.md` — layers, module boundaries (Section 3), data
  flow for key scenarios (Section 4), deployment (Section 7), folder
  structure (Section 8), multi-tenant roadmap (Section 10).

## Tech stack (do not substitute without asking)

- Next.js + TypeScript (App Router), server actions — no separate backend.
- Tailwind CSS.
- PostgreSQL, accessed only through Prisma.
- Auth: simple email/password (single business, few users) for V1.
- Hosting: Vercel + managed Postgres (Supabase/Neon/Railway).

## Folder structure

Mirror architecture-doc.md Section 8: `app/` routes grouped by domain
(purchases, stock, sales, money, workers, tasks, reports), `modules/`
holding the application layer (actions.ts, queries.ts, rules.ts per
domain), `prisma/schema.prisma` as the schema source of truth.

## Domain modules (architecture-doc.md Section 3)

Each module owns its tables and is the ONLY code path allowed to write to
them. UI screens call module server actions; they never write to the
database directly.

| Module      | Owns                                                                      | Key rule                                                                   |
| ----------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Contacts    | contacts                                                                  | One record per real party; contact_type can be BOTH                        |
| Procurement | purchases, purchase_payments, procurement_trips, procurement_trip_workers | equivalent_bags = total_weight_kg ÷ reference_bag_weight_kg (default 43kg) |
| Inventory   | storage_locations, stock                                                  | Stock quantity can never go negative                                       |
| Processing  | processing, processing_outputs                                            | Output quantities + loss should reconcile against input                    |
| Sales       | sales, sale_items, sale_payments                                          | Same due/paid logic as Procurement, mirrored                               |
| Workforce   | workers, worker_payments                                                  | Daily vs monthly wage logic                                                |
| Finance     | expenses + read-only aggregation                                          | Never writes to other modules' tables                                      |
| Tasks       | tasks                                                                     | Auto-creates follow-up when a sale/purchase is left with a balance due     |

## Non-negotiable business rules

- Money and weight fields: fixed-precision numeric, never floating point.
- `equivalent_bags` is always DERIVED (weight_kg / reference_bag_weight_kg),
  never entered directly by a user.
- Stock quantity and `amount_due` must never go negative — enforce this in
  a Prisma transaction at the data layer, not just in the UI.
- Every payment (purchase or sale) is an ADDITIVE record in
  purchase_payments / sale_payments — never overwrite a running total
  directly; always recompute amount_paid / amount_due from the payment
  history.
- Completing a processing run must, in one transaction: insert
  processing_outputs, add new PROCESSED stock rows, and reduce/close the
  source RAW stock row.
- Saving a sale or purchase with amount_due > 0 must auto-create a Task
  (COLLECT_PAYMENT or PAY_SUPPLIER) if one doesn't already exist for it.
- Reference bag weights (default 43kg for RAW procurement, 50kg for PROCESSED
  kernels/trading) are configurable Settings, never hardcoded.
- No batch numbers — stock is tracked by storage_location + variety +
  quality/grade, per MVP-design-doc.md Section 3.3. Preserve
  source_purchase_id / source_processing_output_id for traceability
  underneath, but don't expose "batch" language in the UI.

## Build order — follow phases in sequence, do not skip ahead

1. **Phase 1**: Auth, app shell, Contacts module.
2. **Phase 2**: Purchases, purchase_payments, supplier balances.
3. **Phase 3**: Storage, Stock, Processing, processing_outputs.
4. **Phase 4**: Customers, Sales, sale_payments, receivables.
5. **Phase 5**: Workers, worker_payments, Expenses, payables.
6. **Phase 6**: Tasks, Calendar, full Dashboard.
7. **Phase 7**: Reports — purchases, sales, stock, profit.

Each phase must end with something usable end-to-end (schema + server
actions + screen), matching PRD.md Section 11 (Release Plan). Confirm
which phase we're on before starting work if it isn't stated in the task.

## Explicitly out of scope for V1 — do not build unless asked

AI assistant / natural-language querying, formal accounting or GST
compliance, payroll automation, multi-company/multi-tenant support,
customer-facing portal, native mobile app, WhatsApp/SMS automation,
offline-first sync, subscription billing. (See PRD.md Section 5.2 and
MVP-design-doc.md Section 5.2 for the full list.)

## When a task is ambiguous

Check `docs/PRD.md` Section 12 (Open Questions) first — several real
business rules (exact reference bag weight, worker pay structure, mill
rent structure) are still pending confirmation from the business owner.
Don't hardcode an assumption silently; use the documented default and
leave a `// TODO: confirm with owner — see PRD.md Section 12` comment.

## Definition of done for any task

- Matches the FR-x.x requirement(s) in PRD.md Section 7, if applicable.
- Passes a type-check and build.
- Verified in the built-in browser against the relevant screen spec in
  MVP-design-doc.md Section 4, not just assumed to work.
- No business rule above is violated (check the list before marking done).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
