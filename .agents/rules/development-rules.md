---
trigger: always_on
---

# Development Rules

## Primary Principle

Build the real Groundnut Business SaaS.

Do not build a generic ERP.

Do not add features merely because they are common in ERP software.

## Before Coding

Before modifying business logic:

1. Read docs/confirmed-business-rules.md.
2. Read relevant files under .agents/rules/.
3. Inspect the existing implementation.
4. Identify affected workflows.
5. Preserve existing confirmed behavior.
6. Check whether the requested change conflicts with any confirmed rule.

## No Independent Business Decisions

The developer or AI agent must not independently decide:

- Pricing rules
- Profit formulas
- Yield formulas
- Payment allocation rules
- Stock return destinations
- Credit periods
- Wage calculations
- Mill-rent allocation
- Quality/size relationships
- Accounting treatment
- Other business behavior not explicitly confirmed

If the requirement is unclear, report it.

Do not invent an answer.

## Existing Business Behavior

If existing code implements a confirmed business rule, preserve it.

If existing code conflicts with a confirmed business rule:

1. Identify the conflict.
2. Explain the affected code.
3. Correct it only when the confirmed rule is clear.
4. Do not replace it with generic ERP behavior.

## Data Safety

The current cloud database may contain real business data.

Never:

- Reset the database
- Truncate tables
- Delete all records
- Drop production tables
- Run destructive test scripts
- Corrupt real business data
- Create fake production data without explicit instruction

Testing must be non-destructive.

## Testing

Test realistic business workflows.

Important scenarios include:

- Farmer purchase
- Broker purchase
- Other-trader purchase
- Procurement trip with multiple suppliers
- Partial supplier payment
- Full supplier payment
- Already-processed purchase
- Raw stock sale
- Processed stock sale
- Multi-quality sale
- Multi-size sale
- Customer credit
- Customer installments
- Oldest-first payment allocation
- ADMIN payment allocation override
- Processing with multiple outputs
- External mill processing
- Monthly rented mill
- Daily worker payment
- Monthly worker payment
- Stock movement
- Stock adjustment
- Sales return
- Market price valuation
- Purchase-to-sale traceability

## Testing with Live Database

Because a separate test database may not exist:

Use non-destructive testing.

Do not reset or truncate the database.

For potentially destructive tests, inspect the code and explain the test rather than executing destructive operations against live data.

## Validation

Before considering a feature complete:

- Run TypeScript checks
- Run linting
- Run production build
- Verify database schema
- Verify authorization
- Verify server-side validation
- Verify stock cannot become negative
- Verify payment totals
- Verify receivables/payables
- Verify traceability
- Verify auditability

## UI Changes

Do not change business logic while performing UI-only work.

Do not redesign workflows without confirmation.

## Feature Scope

Phases 1 through 8 are complete (including Phase 8: Advanced Reports & Exports).

Do not restart or rewrite completed phases without identifying a real defect.

Prioritize:

1. Security gaps
2. Data integrity
3. Confirmed business-rule gaps
4. Real-world validation
5. Usability improvements

Only after these should unrelated feature expansion be considered.

## Documentation

When a confirmed business rule changes:

Update:

docs/confirmed-business-rules.md

Then update relevant agent rules.

Do not silently allow code and documentation to disagree.

## Final Rule

If implementation and business reality disagree, business reality wins.