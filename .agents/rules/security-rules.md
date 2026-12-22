---
trigger: always_on
---

# Security Rules

## Authentication

All protected application routes require authentication.

All protected server actions must verify authentication.

Authentication must be enforced server-side.

Do not rely on frontend route hiding.

## Authorization

The system has two roles:

### ADMIN

Full access.

### DATA_ENTRY

Operational create/edit/view access (including operational stock, customer/supplier balances, and payment recording on operational routes `/purchases`, `/sales`, `/contacts`, `/stock`, `/tasks`, `/workers`) without management dashboards (`/`), `/money`, `/reports`, `/audit`, `/settings`, ADMIN adjustments/allocation overrides, financial AI tools, financial alerts, or public passbook share-link creation/rotation.

Authorization must be enforced on the server using active `TenantMember.role` and `Tenant.status === 'ACTIVE'`, never `User.role` alone or frontend navigation hiding.

### Multi-Tenant & Platform Admin Boundaries

- Platform Admins (`isPlatformAdmin`) are strictly isolated to `/platform-admin` unless explicitly invited as a `TenantMember` of a workspace; never auto-attach Platform Admins to customer tenants or let `isPlatformAdmin` bypass `TenantMember.role`.
- Tenant Admins may never reset passwords or modify global credentials of `isPlatformAdmin` users or users belonging to other active tenants.
- Tenant invitation acceptance must never silently overwrite an existing user's password or name.
- Public passbook links (`/p/statement/[token]`) require an `ACTIVE` tenant, must enforce token expiry strictly, must exclude internal payment notes, and may only be created or rotated by `ADMIN`.

## ADMIN-Only Operations

ADMIN authorization is required for operations such as:

- Business dashboard access
- Management reports
- User management
- Permission management
- Stock adjustments
- Manual payment allocation overrides
- Management settings
- Other explicitly management-only functions

## Session Security

Session tokens must support invalidation after security-sensitive changes.

Password changes or account revocation must not leave indefinitely valid sessions active.

Use a server-validated token/session version or equivalent mechanism.

Do not rely only on long-lived JWT expiry.

## JWT

JWT secrets must be stored securely.

Never hardcode secrets.

Never use development fallback secrets in production.

If required production secrets are missing, fail safely.

## Passwords

Passwords must be hashed using a secure password hashing algorithm.

Never store plaintext passwords.

Never log passwords.

## Rate Limiting

Authentication endpoints should have protection against repeated login attempts.

A reasonable baseline is:

5 login attempts per 15 minutes per IP.

Do not weaken authentication controls merely for development convenience.

## Input Validation

Validate all user input server-side.

Validate:

- IDs
- Dates
- Quantities
- Prices
- Amounts
- Payment methods
- Roles
- Contact types
- Stock types
- Processing types
- Status values

Never trust client-provided totals or balances.

## Financial Security

Financial mutations must be transactional.

Do not allow:

- Negative payment amounts
- Invalid payment totals
- Negative balances
- Unauthorized payment edits
- Silent historical payment deletion

## Inventory Security

Never allow stock to become negative.

Stock reduction must be atomic.

Do not trust client-side stock availability.

## Auditability

Important changes should preserve:

- User
- Timestamp
- Change
- Reason where applicable

Do not silently destroy financial or inventory history.

## Database Safety

Never expose database credentials to the browser.

Never place secrets in client-side environment variables.

Do not execute destructive operations against the live business database during testing.

## Error Handling

Do not expose:

- Database credentials
- Stack traces containing secrets
- Internal authentication secrets
- Sensitive configuration

Production errors should be safe and user-readable.

## Authorization Rule

Every new server action must answer:

1. Who is authenticated?
2. What role do they have?
3. Are they authorized to perform this operation?
4. Is the operation valid for the current business state?

If any answer is unclear, stop and inspect the requirement.