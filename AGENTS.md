# Groundnut Business SaaS Agent Instructions

## Mandatory Reading

Before modifying this project, read:

1. docs/confirmed-business-rules.md
2. .agents/rules/business-rules.md
3. .agents/rules/architecture-rules.md
4. .agents/rules/development-rules.md
5. .agents/rules/security-rules.md
6. .agents/rules/ui-rules.md

These files define the current business, architecture, development, security and UI rules.

## Source of Truth

The priority order is:

1. Confirmed real-world business requirements
2. docs/confirmed-business-rules.md
3. .agents/rules/
4. Existing implementation
5. Generic software conventions
6. AI assumptions

Never reverse this order.

## Business Reality Comes First

This application represents a real groundnut trading and processing business.

Do not redesign the business workflow to match a generic ERP.

Do not decide that another workflow is "better" without explicit business confirmation.

Do not replace a confirmed workflow with standard accounting behavior.

## No Guessing

If a business requirement is unclear:

- Do not guess.
- Do not invent.
- Do not silently choose.
- Do not use generic ERP behavior as the answer.
- Identify the exact unresolved decision.
- Explain which part of the application is affected.

## Financial Rules

Never invent:

- Profit formulas
- Cost allocation rules
- Payment allocation rules
- Pricing rules
- Credit-period rules
- Accounting treatment

unless they are explicitly confirmed.

## Inventory Rules

Actual KG is the source of truth.

Raw reference bag:

43 KG

Processed reference bag:

50 KG

Equivalent bags are derived.

Do not allow negative stock.

Preserve stock movement history.

ADMIN stock adjustments require reasons and auditability.

## Payment Rules

Payments are historical records.

Do not overwrite payment history.

Default allocation is oldest outstanding first.

ADMIN can override allocation.

Payment date is mandatory.

Transaction reference is optional.

## Roles

ADMIN:

Full access.

DATA_ENTRY:

Operational create/edit/view access but no management dashboard or management-only functions.

Server-side authorization is mandatory.

## Database Safety

The database may contain real business data.

Never:

- Reset it
- Truncate it
- Drop production tables
- Delete all data
- Run destructive test scripts

unless explicitly instructed and the target environment is confirmed safe.

## Testing

Prefer non-destructive tests.

Test realistic business workflows.

Verify:

- Financial totals
- Stock totals
- Payment balances
- Receivables
- Payables
- Traceability
- Authorization
- Auditability

## Code Quality

Keep the code:

- Type-safe
- Modular
- Maintainable
- Simple
- Consistent with existing architecture

Avoid unnecessary abstraction.

Avoid unnecessary dependencies.

Avoid premature microservices.

## UI

Use the confirmed light agricultural business design.

Do not introduce dark mode.

Do not introduce rainbow module colors.

Do not use emojis as primary navigation icons.

## Documentation

When a confirmed business rule changes:

1. Update docs/confirmed-business-rules.md.
2. Update affected .agents/rules/ files.
3. Update implementation.
4. Test the affected workflow.

Documentation and implementation must remain aligned.

## Existing Project Rules

Keep and follow the existing generated Next.js/Antigravity agent instructions already present in the project.

If there is a conflict between generic generated instructions and confirmed business rules, confirmed business rules take priority for business behavior.

## Absolute Rule

The developer or AI agent must not independently make business decisions.

When implementation requires a business decision:

STOP.

REPORT THE DECISION.

DO NOT INVENT THE ANSWER.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
