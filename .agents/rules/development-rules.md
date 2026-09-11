---
trigger: always_on
---

# Groundnut SaaS Development Rules

## 1. Read Before Coding

Before implementing a task:

1. Read AGENTS.md.
2. Read the relevant section of docs/PRD.md.
3. Read the relevant section of docs/MVP-design-doc.md.
4. Read the relevant section of docs/architecture-doc.md.
5. Inspect the existing implementation.
6. Then plan the change.

Do not blindly generate code.

## 2. Follow the Build Phases

Build in this order:

Phase 1:
Auth + App Shell + Contacts

Phase 2:
Purchases + Purchase Payments + Supplier Balances

Phase 3:
Storage + Stock + Processing + Processing Outputs

Phase 4:
Customers + Sales + Sale Payments + Receivables

Phase 5:
Workers + Worker Payments + Expenses + Payables

Phase 6:
Tasks + Calendar + Dashboard

Phase 7:
Reports

Do not jump to later phases unless explicitly requested.

## 3. Vertical Slices

Build features vertically:

Database
→ Business Logic
→ Server Action
→ UI
→ Validation
→ Testing

Do not build every database table first and leave the application unusable.

Every completed phase should produce something usable.

## 4. Before Changing Existing Code

Inspect:

- related module
- database schema
- existing server actions
- related UI
- validation
- types

Avoid unnecessary rewrites.

Prefer small, understandable changes.

## 5. Do Not Duplicate Business Logic

Calculations and business rules should live in application/domain logic.

Do not duplicate important calculations independently across:

- UI
- server actions
- reports

For example:

equivalent_bags calculation must have one authoritative implementation.

## 6. Validation

Validate input on the server.

Client-side validation improves UX but is not sufficient.

Important validation includes:

- positive weights
- valid rates
- valid payments
- valid stock deductions
- valid contact relationships
- valid transaction states

## 7. Database Migrations

Schema changes must use Prisma migrations.

Do not manually modify production database structure without a migration.

Keep schema.prisma as the source of truth.

## 8. Testing

For every meaningful feature:

- type-check
- build
- test important business calculations
- test failure cases
- test negative-balance prevention
- test negative-stock prevention
- test payment calculations
- test processing stock updates

## 9. Browser Verification

After completing a UI feature:

1. Start the development server.
2. Open the relevant page in the browser.
3. Test the actual user flow.
4. Compare against the screen requirements.
5. Fix obvious UX problems.

Do not declare a screen complete merely because TypeScript compiles.

## 10. Definition of Done

A feature is complete only when:

- requirements are satisfied
- database changes work
- server actions work
- UI works
- validation works
- important failure cases are handled
- type-check passes
- build passes
- browser verification passes

## 11. Open Questions

If implementation depends on an unresolved business rule:

STOP before silently deciding.

Check:

docs/PRD.md → Open Questions

If still unresolved:

- use documented defaults where explicitly provided
- add a TODO
- tell the user what needs confirmation

## 12. Keep V1 Small

The goal is a working product used by the real business.

Prefer:

simple
reliable
understandable

over:

clever
abstract
over-engineered

Do not introduce unnecessary libraries or architecture.
