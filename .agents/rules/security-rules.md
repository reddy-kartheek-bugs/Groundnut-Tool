---
trigger: always_on
---

# Groundnut SaaS Security Rules

## 1. Authentication

Every application screen must require authentication.

There must be no unauthenticated write path.

Server actions must verify the user's authenticated session before modifying data.

## 2. Authorization

V1 can use a simple Owner/Staff permission model.

Still structure permission checks so they can become more granular later.

Example:

canEditPurchase(user)

Do not scatter authorization logic throughout UI components.

## 3. Secrets

Never commit:

- database passwords
- API keys
- authentication secrets
- private credentials

Use environment variables.

Never place secrets in client-side code.

## 4. Server Actions

Treat every server action as an externally callable boundary.

Validate all inputs.

Authenticate the request.

Authorize the operation.

Then perform the database operation.

Never trust values coming from the browser.

## 5. Financial Data

Payments are financial records.

Never:

- overwrite payment history
- allow negative balances
- trust client-calculated totals
- use floating point as authoritative money values

Financial mutations must happen transactionally.

## 6. Stock Data

Never trust the client to determine whether enough stock exists.

The server/database transaction must verify available stock before deduction.

Never allow stock quantity to become negative.

## 7. Error Handling

Do not expose:

- stack traces
- SQL errors
- Prisma internals
- database credentials
- environment variables

Return business-friendly errors.

Log technical details server-side.

## 8. Auditability

Critical operations should preserve enough information to investigate discrepancies.

Especially:

- payments
- processing completion
- stock changes
- important financial actions

Do not silently delete historical financial records.

## 9. Database Safety

Use foreign keys.

Use transactions for multi-step operations.

Use regular automated database backups.

The business data contains financial and inventory information and must be treated as important data.

## 10. Production Safety

Do not experiment against production data.

Use development/preview environments for development.

Production should contain real business data only after the workflow has been validated.

Never use destructive database commands against production without explicit confirmation.
