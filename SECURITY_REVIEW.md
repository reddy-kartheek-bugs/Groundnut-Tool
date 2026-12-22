# Security Review — Groundnut Business OS

**Repository:** `Groundnut-Tool`
**Base Commit:** `9ef730a` (`main`)
**Review Status:** Complete (364 / 364 files reviewed; 16 skipped)
**Remediation Status:** Application-layer hardening complete (`SEC-001`–`SEC-061` addressed in working tree; `SEC-056` schema DDL & residual items documented below)

## Scope & Skipped Files

Total Git-tracked files: **380**
Files included in review: **364**
Skipped files (**16** — images/icons and lock file only):
- `package-lock.json` (lock file)
- `app/favicon.ico` (image)
- `app/icon.svg` (image)
- `public/favicon.ico` (image)
- `public/file.svg` (image)
- `public/globe.svg` (image)
- `public/icon.svg` (image)
- `public/icons/apple-touch-icon.png` (image)
- `public/icons/icon-192.png` (image)
- `public/icons/icon-512.png` (image)
- `public/icons/icon-512.svg` (image)
- `public/icons/icon-maskable-192.png` (image)
- `public/icons/icon-maskable-512.png` (image)
- `public/icons/icon-maskable-512.svg` (image)
- `public/next.svg` (image)
- `public/window.svg` (image)

---

## File Review Checklist

### 1. Auth and Lib (15)
- [x] `lib/auth.ts`
- [x] `lib/db.ts`
- [x] `lib/i18n/actions.ts`
- [x] `lib/i18n/config.ts`
- [x] `lib/i18n/context.tsx`
- [x] `lib/i18n/server.ts`
- [x] `lib/push-client.ts`
- [x] `lib/rate-limit.ts`
- [x] `lib/tenant.ts`
- [x] `lib/utils.ts`
- [x] `lib/whatsapp.ts`
- [x] `modules/auth/actions.ts`
- [x] `modules/auth/password-reset.ts`
- [x] `modules/auth/queries.ts`
- [x] `modules/auth/rules.ts`

### 2. API Routes and `proxy.ts` (3)
- [x] `app/api/cron/alerts/route.ts`
- [x] `app/api/reports/export/route.ts`
- [x] `proxy.ts`

### 3. Modules (89)
- [x] `modules/ai/actions.ts`
- [x] `modules/ai/config.ts`
- [x] `modules/ai/provider/factory.ts`
- [x] `modules/ai/provider/gemini.ts`
- [x] `modules/ai/provider/mock.ts`
- [x] `modules/ai/provider/openai.ts`
- [x] `modules/ai/provider/schema-converter.ts`
- [x] `modules/ai/service.ts`
- [x] `modules/ai/tools/executor.ts`
- [x] `modules/ai/tools/get-business-comparison.ts`
- [x] `modules/ai/tools/get-current-stock.ts`
- [x] `modules/ai/tools/get-customer-history.ts`
- [x] `modules/ai/tools/get-customer-receivables.ts`
- [x] `modules/ai/tools/get-expense-summary.ts`
- [x] `modules/ai/tools/get-market-price-summary.ts`
- [x] `modules/ai/tools/get-overdue-payments.ts`
- [x] `modules/ai/tools/get-payment-history.ts`
- [x] `modules/ai/tools/get-processing-analysis.ts`
- [x] `modules/ai/tools/get-processing-summary.ts`
- [x] `modules/ai/tools/get-procurement-summary.ts`
- [x] `modules/ai/tools/get-purchase-profit-detail.ts`
- [x] `modules/ai/tools/get-purchase-summary.ts`
- [x] `modules/ai/tools/get-realized-profit.ts`
- [x] `modules/ai/tools/get-sales-summary.ts`
- [x] `modules/ai/tools/get-stock-traceability.ts`
- [x] `modules/ai/tools/get-supplier-history.ts`
- [x] `modules/ai/tools/get-supplier-payables.ts`
- [x] `modules/ai/tools/get-tasks-due.ts`
- [x] `modules/ai/tools/get-unsold-stock-value.ts`
- [x] `modules/ai/tools/registry.ts`
- [x] `modules/ai/tools/schemas.ts`
- [x] `modules/ai/types.ts`
- [x] `modules/alerts/actions.ts`
- [x] `modules/alerts/engine.ts`
- [x] `modules/alerts/push.ts`
- [x] `modules/alerts/queries.ts`
- [x] `modules/alerts/types.ts`
- [x] `modules/audit/diff.ts`
- [x] `modules/audit/queries.ts`
- [x] `modules/audit/service.ts`
- [x] `modules/audit/types.ts`
- [x] `modules/contacts/actions.ts`
- [x] `modules/contacts/queries.ts`
- [x] `modules/contacts/rules.ts`
- [x] `modules/contacts/share-actions.ts`
- [x] `modules/contacts/share.ts`
- [x] `modules/finance/actions.ts`
- [x] `modules/finance/follow-up-actions.ts`
- [x] `modules/finance/follow-up-queries.ts`
- [x] `modules/finance/follow-up-rules.ts`
- [x] `modules/finance/queries.ts`
- [x] `modules/finance/rules.ts`
- [x] `modules/inventory/actions.ts`
- [x] `modules/inventory/queries.ts`
- [x] `modules/inventory/rules.ts`
- [x] `modules/inventory/traceability.ts`
- [x] `modules/inventory/valuation.ts`
- [x] `modules/processing/actions.ts`
- [x] `modules/processing/queries.ts`
- [x] `modules/processing/rules.ts`
- [x] `modules/procurement/actions.ts`
- [x] `modules/procurement/profitability.ts`
- [x] `modules/procurement/queries.ts`
- [x] `modules/procurement/rules.ts`
- [x] `modules/procurement/trip-cost-analysis.ts`
- [x] `modules/reporting/queries.ts`
- [x] `modules/reporting/rules.ts`
- [x] `modules/reporting/types.ts`
- [x] `modules/sales/actions.ts`
- [x] `modules/sales/queries.ts`
- [x] `modules/sales/rules.ts`
- [x] `modules/settings/actions.ts`
- [x] `modules/settings/queries.ts`
- [x] `modules/tasks/actions.ts`
- [x] `modules/tasks/queries.ts`
- [x] `modules/tasks/rules.ts`
- [x] `modules/tenants/actions.ts`
- [x] `modules/tenants/queries.ts`
- [x] `modules/tenants/types.ts`
- [x] `modules/users/actions.ts`
- [x] `modules/users/queries.ts`
- [x] `modules/users/rules.ts`
- [x] `modules/varieties/actions.ts`
- [x] `modules/varieties/queries.ts`
- [x] `modules/varieties/seeds.ts`
- [x] `modules/varieties/types.ts`
- [x] `modules/workforce/actions.ts`
- [x] `modules/workforce/queries.ts`
- [x] `modules/workforce/rules.ts`

### 4. App Pages and Views (106)
- [x] `app/(auth)/accept-invitation/page.tsx`
- [x] `app/(auth)/login/page.tsx`
- [x] `app/(auth)/reset-password/page.tsx`
- [x] `app/(dashboard)/alerts/alerts-view.tsx`
- [x] `app/(dashboard)/alerts/page.tsx`
- [x] `app/(dashboard)/assistant/assistant-client-view.tsx`
- [x] `app/(dashboard)/assistant/page.tsx`
- [x] `app/(dashboard)/audit/audit-client-view.tsx`
- [x] `app/(dashboard)/audit/page.tsx`
- [x] `app/(dashboard)/contacts/[id]/contact-follow-up-card.tsx`
- [x] `app/(dashboard)/contacts/[id]/delete-contact-button.tsx`
- [x] `app/(dashboard)/contacts/[id]/edit-contact-modal.tsx`
- [x] `app/(dashboard)/contacts/[id]/farmer-procurement-profile.tsx`
- [x] `app/(dashboard)/contacts/[id]/page.tsx`
- [x] `app/(dashboard)/contacts/new/page.tsx`
- [x] `app/(dashboard)/contacts/page.tsx`
- [x] `app/(dashboard)/expenses/new/new-expense-form.tsx`
- [x] `app/(dashboard)/expenses/new/page.tsx`
- [x] `app/(dashboard)/expenses/page.tsx`
- [x] `app/(dashboard)/layout.tsx`
- [x] `app/(dashboard)/money/follow-ups/follow-ups-view.tsx`
- [x] `app/(dashboard)/money/follow-ups/page.tsx`
- [x] `app/(dashboard)/money/page.tsx`
- [x] `app/(dashboard)/money/record-expense-payment-modal.tsx`
- [x] `app/(dashboard)/money/record-mill-payment-modal.tsx`
- [x] `app/(dashboard)/money/to-receive/page.tsx`
- [x] `app/(dashboard)/page.tsx`
- [x] `app/(dashboard)/platform-admin/page.tsx`
- [x] `app/(dashboard)/processing/[id]/output-grading-view.tsx`
- [x] `app/(dashboard)/processing/[id]/page.tsx`
- [x] `app/(dashboard)/processing/new/new-run-form.tsx`
- [x] `app/(dashboard)/processing/new/page.tsx`
- [x] `app/(dashboard)/processing/page.tsx`
- [x] `app/(dashboard)/purchases/[id]/page.tsx`
- [x] `app/(dashboard)/purchases/[id]/profitability/page.tsx`
- [x] `app/(dashboard)/purchases/[id]/purchase-trip-card.tsx`
- [x] `app/(dashboard)/purchases/[id]/record-payment-modal.tsx`
- [x] `app/(dashboard)/purchases/[id]/traceability/page.tsx`
- [x] `app/(dashboard)/purchases/farmers/page.tsx`
- [x] `app/(dashboard)/purchases/new/new-purchase-form.tsx`
- [x] `app/(dashboard)/purchases/new/page.tsx`
- [x] `app/(dashboard)/purchases/page.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/add-trip-expense-modal.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/edit-trip-modal.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/link-existing-expense-modal.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/link-existing-purchase-modal.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/page.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/trip-status-updater.tsx`
- [x] `app/(dashboard)/purchases/trips/[id]/unlink-item-button.tsx`
- [x] `app/(dashboard)/purchases/trips/new-trip-modal.tsx`
- [x] `app/(dashboard)/purchases/trips/page.tsx`
- [x] `app/(dashboard)/purchases/trips/trip-filters.tsx`
- [x] `app/(dashboard)/purchases/villages/[village]/page.tsx`
- [x] `app/(dashboard)/purchases/villages/page.tsx`
- [x] `app/(dashboard)/reports/components/customer-receivables-view.tsx`
- [x] `app/(dashboard)/reports/components/finance-reports-view.tsx`
- [x] `app/(dashboard)/reports/components/processing-output-view.tsx`
- [x] `app/(dashboard)/reports/components/stock-reports-view.tsx`
- [x] `app/(dashboard)/reports/components/supplier-report-view.tsx`
- [x] `app/(dashboard)/reports/components/village-report-view.tsx`
- [x] `app/(dashboard)/reports/page.tsx`
- [x] `app/(dashboard)/reports/report-filters.tsx`
- [x] `app/(dashboard)/sales/[id]/digital-patti.tsx`
- [x] `app/(dashboard)/sales/[id]/page.tsx`
- [x] `app/(dashboard)/sales/[id]/record-payment-modal.tsx`
- [x] `app/(dashboard)/sales/[id]/sales-return-modal.tsx`
- [x] `app/(dashboard)/sales/new/new-sale-form.tsx`
- [x] `app/(dashboard)/sales/new/page.tsx`
- [x] `app/(dashboard)/sales/page.tsx`
- [x] `app/(dashboard)/sales/receivables/page.tsx`
- [x] `app/(dashboard)/settings/market-prices/page.tsx`
- [x] `app/(dashboard)/settings/notifications/notifications-settings-view.tsx`
- [x] `app/(dashboard)/settings/notifications/page.tsx`
- [x] `app/(dashboard)/settings/page.tsx`
- [x] `app/(dashboard)/settings/reference-weights-form.tsx`
- [x] `app/(dashboard)/settings/users/page.tsx`
- [x] `app/(dashboard)/settings/users/users-client-view.tsx`
- [x] `app/(dashboard)/settings/varieties/page.tsx`
- [x] `app/(dashboard)/settings/varieties/varieties-client-view.tsx`
- [x] `app/(dashboard)/stock/[id]/traceability/page.tsx`
- [x] `app/(dashboard)/stock/market-prices/market-price-client.tsx`
- [x] `app/(dashboard)/stock/market-prices/page.tsx`
- [x] `app/(dashboard)/stock/new-room-modal.tsx`
- [x] `app/(dashboard)/stock/page.tsx`
- [x] `app/(dashboard)/stock/stock-modals.tsx`
- [x] `app/(dashboard)/stock/stock-tabs-section.tsx`
- [x] `app/(dashboard)/tasks/[id]/page.tsx`
- [x] `app/(dashboard)/tasks/[id]/task-detail-client.tsx`
- [x] `app/(dashboard)/tasks/calendar/calendar-view.tsx`
- [x] `app/(dashboard)/tasks/new/new-task-form.tsx`
- [x] `app/(dashboard)/tasks/new/page.tsx`
- [x] `app/(dashboard)/tasks/page.tsx`
- [x] `app/(dashboard)/tasks/task-filter-bar.tsx`
- [x] `app/(dashboard)/tasks/task-item-card.tsx`
- [x] `app/(dashboard)/workers/[id]/edit-worker-modal.tsx`
- [x] `app/(dashboard)/workers/[id]/page.tsx`
- [x] `app/(dashboard)/workers/[id]/record-worker-payment-modal.tsx`
- [x] `app/(dashboard)/workers/[id]/worker-status-button.tsx`
- [x] `app/(dashboard)/workers/new/new-worker-form.tsx`
- [x] `app/(dashboard)/workers/new/page.tsx`
- [x] `app/(dashboard)/workers/page.tsx`
- [x] `app/globals.css`
- [x] `app/layout.tsx`
- [x] `app/manifest.ts`
- [x] `app/p/statement/[token]/page.tsx`
- [x] `app/p/statement/[token]/statement-passbook-view.tsx`

### 5. Components (25)
- [x] `components/ai/floating-ai-assistant.tsx`
- [x] `components/app-nav.tsx`
- [x] `components/auth/accept-invitation-form.tsx`
- [x] `components/auth/reset-password-form.tsx`
- [x] `components/contacts/share-statement-button.tsx`
- [x] `components/dashboard-shell.tsx`
- [x] `components/language-switcher.tsx`
- [x] `components/money-subnav.tsx`
- [x] `components/money/create-follow-up-task-modal.tsx`
- [x] `components/money/update-promised-date-modal.tsx`
- [x] `components/money/whatsapp-reminder-button.tsx`
- [x] `components/platform-admin/tenant-manager.tsx`
- [x] `components/procurement-subnav.tsx`
- [x] `components/procurement/bag-wise-entry-table.tsx`
- [x] `components/procurement/view-physical-bags-modal.tsx`
- [x] `components/purchases/share-purchase-patti-button.tsx`
- [x] `components/pwa-provider.tsx`
- [x] `components/pwa-settings-card.tsx`
- [x] `components/sales/upi-qr-card.tsx`
- [x] `components/settings-subnav.tsx`
- [x] `components/settings/upi-settings-form.tsx`
- [x] `components/settle-hamali-modal.tsx`
- [x] `components/subnav.tsx`
- [x] `components/ui/custom-select.tsx`
- [x] `components/ui/interactive-upi-widget.tsx`

### 6. Scripts, Prisma, and Config (23)
- [x] `.github/workflows/ci.yml`
- [x] `.gitignore`
- [x] `eslint.config.mjs`
- [x] `next.config.ts`
- [x] `package.json`
- [x] `postcss.config.mjs`
- [x] `prisma/schema.prisma`
- [x] `prisma/seed.ts`
- [x] `public/manifest.json`
- [x] `public/offline.html`
- [x] `public/sw.js`
- [x] `scripts/migrate-first-tenant.ts`
- [x] `scripts/test-ai-assistant-phase2.ts`
- [x] `scripts/test-ai-assistant.ts`
- [x] `scripts/test-app-audit.ts`
- [x] `scripts/test-floating-ai-and-security.ts`
- [x] `scripts/test-i18n.ts`
- [x] `scripts/test-multi-tenancy-isolation.ts`
- [x] `scripts/test-payment-followups.ts`
- [x] `scripts/test-procurement-intelligence.ts`
- [x] `scripts/test-user-management.ts`
- [x] `scripts/verify-market-prices.ts`
- [x] `tsconfig.json`

### 7. Rules, Docs, and i18n Messages (103)
- [x] `.agents/rules/architecture-rules.md`
- [x] `.agents/rules/business-rules.md`
- [x] `.agents/rules/development-rules.md`
- [x] `.agents/rules/security-rules.md`
- [x] `.agents/rules/ui-rules.md`
- [x] `AGENTS.md`
- [x] `CLAUDE.md`
- [x] `README.md`
- [x] `docs/Groundnut_Business_SaaS_MVP_Design_Document.md`
- [x] `docs/Groundnut_Business_SaaS_PRD.md`
- [x] `docs/Groundnut_Business_SaaS_System_Architecture.md`
- [x] `docs/application-flowchart.html`
- [x] `docs/application-flowchart.md`
- [x] `docs/confirmed-business-rules.md`
- [x] `messages/en/alerts.ts`
- [x] `messages/en/assistant.ts`
- [x] `messages/en/audit.ts`
- [x] `messages/en/common.ts`
- [x] `messages/en/contacts.ts`
- [x] `messages/en/dashboard.ts`
- [x] `messages/en/expenses.ts`
- [x] `messages/en/index.ts`
- [x] `messages/en/money.ts`
- [x] `messages/en/navigation.ts`
- [x] `messages/en/processing.ts`
- [x] `messages/en/procurement.ts`
- [x] `messages/en/purchases.ts`
- [x] `messages/en/reports.ts`
- [x] `messages/en/sales.ts`
- [x] `messages/en/settings.ts`
- [x] `messages/en/stock.ts`
- [x] `messages/en/tasks.ts`
- [x] `messages/en/users.ts`
- [x] `messages/en/validation.ts`
- [x] `messages/en/varieties.ts`
- [x] `messages/en/workers.ts`
- [x] `messages/gu/alerts.ts`
- [x] `messages/gu/assistant.ts`
- [x] `messages/gu/audit.ts`
- [x] `messages/gu/common.ts`
- [x] `messages/gu/contacts.ts`
- [x] `messages/gu/dashboard.ts`
- [x] `messages/gu/expenses.ts`
- [x] `messages/gu/index.ts`
- [x] `messages/gu/money.ts`
- [x] `messages/gu/navigation.ts`
- [x] `messages/gu/processing.ts`
- [x] `messages/gu/procurement.ts`
- [x] `messages/gu/purchases.ts`
- [x] `messages/gu/reports.ts`
- [x] `messages/gu/sales.ts`
- [x] `messages/gu/settings.ts`
- [x] `messages/gu/stock.ts`
- [x] `messages/gu/tasks.ts`
- [x] `messages/gu/users.ts`
- [x] `messages/gu/validation.ts`
- [x] `messages/gu/varieties.ts`
- [x] `messages/gu/workers.ts`
- [x] `messages/index.ts`
- [x] `messages/kn/alerts.ts`
- [x] `messages/kn/assistant.ts`
- [x] `messages/kn/audit.ts`
- [x] `messages/kn/common.ts`
- [x] `messages/kn/contacts.ts`
- [x] `messages/kn/dashboard.ts`
- [x] `messages/kn/expenses.ts`
- [x] `messages/kn/index.ts`
- [x] `messages/kn/money.ts`
- [x] `messages/kn/navigation.ts`
- [x] `messages/kn/processing.ts`
- [x] `messages/kn/procurement.ts`
- [x] `messages/kn/purchases.ts`
- [x] `messages/kn/reports.ts`
- [x] `messages/kn/sales.ts`
- [x] `messages/kn/settings.ts`
- [x] `messages/kn/stock.ts`
- [x] `messages/kn/tasks.ts`
- [x] `messages/kn/users.ts`
- [x] `messages/kn/validation.ts`
- [x] `messages/kn/varieties.ts`
- [x] `messages/kn/workers.ts`
- [x] `messages/te/alerts.ts`
- [x] `messages/te/assistant.ts`
- [x] `messages/te/audit.ts`
- [x] `messages/te/common.ts`
- [x] `messages/te/contacts.ts`
- [x] `messages/te/dashboard.ts`
- [x] `messages/te/expenses.ts`
- [x] `messages/te/index.ts`
- [x] `messages/te/money.ts`
- [x] `messages/te/navigation.ts`
- [x] `messages/te/processing.ts`
- [x] `messages/te/procurement.ts`
- [x] `messages/te/purchases.ts`
- [x] `messages/te/reports.ts`
- [x] `messages/te/sales.ts`
- [x] `messages/te/settings.ts`
- [x] `messages/te/stock.ts`
- [x] `messages/te/tasks.ts`
- [x] `messages/te/users.ts`
- [x] `messages/te/validation.ts`
- [x] `messages/te/varieties.ts`
- [x] `messages/te/workers.ts`

---

## Findings Log

### Batch 1 — Auth and Lib (Partial)

- **SEC-001** | **Severity:** Critical | **Status:** Confirmed (verified across callers & schema) | **File:** [lib/auth.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/auth.ts#L70-L181)
  - **Issue:** `getSession()` returns a valid `SessionPayload` even when the user has **no active tenant membership** (`session.tenantId` remains `undefined`) or when their tenant's `status` is `SUSPENDED` / `DISABLED`. Furthermore, `requireAuth()`, `requireAdmin()`, `assertAdmin()`, and `requireRole()` only inspect `session.role` (the legacy global `User.role` column) rather than `TenantMember.role` or `tenant.status`, and the `memberships` query (`take: 1` at lines 95–103) has no `orderBy`.
  - **How it could be exploited:**
    1. If any server action or page uses `session.tenantId` directly without calling `getTenantContext()`, a user whose membership was revoked/suspended (or who lacks an active membership) has `tenantId: undefined`. In Prisma, `where: { tenantId: undefined }` is treated as "do not filter on `tenantId`", returning or mutating rows across **all tenants**.
    2. A user belonging to a `SUSPENDED` or `DISABLED` tenant (or downgraded to `DATA_ENTRY` in `TenantMember.role` while `User.role` remains `ADMIN`) still passes `requireAdmin()` / `assertAdmin()` / `requireRole()`.
    3. Multi-tenant users with >1 active membership receive a non-deterministic tenant from `take: 1` without `orderBy`.
  - **Fix:** Make `getSession()` fail-closed (or exclude tenant context cleanly while refusing `requireAuth()`/`assertAdmin()` when no active membership + `ACTIVE` tenant exist unless explicitly on `/platform-admin`), enforce `TenantMember.role` instead of `User.role`, add deterministic `orderBy` (or active-tenant selection), and migrate all callers of `requireAdmin()`/`assertAdmin()` to `requireTenantAdmin()`.

- **SEC-002** | **Severity:** High | **Status:** Confirmed (Business Rule Clarification Needed) | **File:** [lib/tenant.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/tenant.ts#L52-L112)
  - **Issue:** In `getTenantContext()` (lines 52–75), if a Platform Admin (`isPlatformAdmin: true`) has no active `TenantMember` row, the code automatically queries `db.tenant.findFirst({ where: { status: TenantStatus.ACTIVE }, orderBy: { createdAt: 'asc' } })` and grants them full `ADMIN` context inside the oldest customer's business workspace. Additionally, `requireTenantAdmin()` (line 107) bypasses `context.role !== 'ADMIN'` whenever `context.isPlatformAdmin` is true, and `memberships` (`take: 1` at lines 36–41) lacks `orderBy`.
  - **How it could be exploited:** A Platform Admin visiting operational routes (or any compromised platform-admin account) silently reads and mutates the first customer tenant's confidential financial, stock, and contact records without an explicit membership or tenant-impersonation audit trail. Also, a platform admin who is legitimately a `DATA_ENTRY` member in a tenant is silently elevated to tenant `ADMIN` via `!context.isPlatformAdmin`.
  - **Fix:** Separate platform administration (`/platform-admin`) from business workspace access: do not auto-attach platform admins to the first tenant in `getTenantContext()`, require explicit `TenantMember` membership (or explicit audited support-access confirmation if intended), and remove the `!context.isPlatformAdmin` role override inside `requireTenantAdmin()`.

- **SEC-003** | **Severity:** High | **Status:** Confirmed | **File:** [modules/auth/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/actions.ts#L43-L100)
  - **Issue:** Multiple flaws in login rate limiting:
    1. `clientIp` trusts the leftmost entry of `x-forwarded-for` (`split(',')[0]`), which is attacker-spoofable behind proxies that append to `X-Forwarded-For`.
    2. Rate limiting is keyed by `(clientIp, email)` in memory (`rateLimitKey`) and queried in PostgreSQL with `where: { actorEmail: email }` and `take: 50`. An attacker from a single IP can spray passwords across unlimited distinct emails without ever hitting the 5-attempt limit, and flooding 50 failures for an email from other/spoofed IPs pushes an attacking IP's failures out of `take: 50` (evading the lock).
    3. `loginAction` does not verify `TenantMember` / `Tenant.status` before issuing a session, and redirects based on `User.role` rather than `TenantMember.role`.
  - **How it could be exploited:** Attackers can brute-force/password-spray accounts across tenants from a single IP or spoof `X-Forwarded-For` headers to bypass the 5-attempt lockout entirely. Users from suspended/disabled tenants can also still log in and obtain a valid session cookie.
  - **Fix:** Enforce a separate per-IP limit (using trusted edge headers such as `x-real-ip` / `x-vercel-forwarded-for` or rightmost untrusted hop, plus a DB `AuditLog` query on `metadata->>'clientIp'` independent of email), keep a per-email soft limit/cooldown, and validate active tenant membership and `Tenant.status === 'ACTIVE'` during login (unless `isPlatformAdmin`).

- **SEC-004** | **Severity:** Medium | **Status:** Confirmed | **File:** [lib/db.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/db.ts#L8-L35)
  - **Issue:** The Prisma `$allOperations` query extension automatically retries *any* database operation (including writes/increments/deletes) up to 2 times when encountering `'Closed'` or connection timeout errors.
  - **How it could be exploited / Triggered:** If a network drop occurs after PostgreSQL commits a non-idempotent mutation (e.g., recording a payment, incrementing `tokenVersion`, or deducting stock) but before the response reaches the app server, the automatic retry can execute the mutation twice, causing duplicate financial records or double stock deductions under transient network conditions.
  - **Fix:** Restrict automatic retries strictly to read operations (`findUnique`, `findFirst`, `findMany`, `count`, `aggregate`, `groupBy`) and never blindly retry mutations (`create`, `update`, `upsert`, `delete`, `$executeRaw`, transactions).

- **SEC-005** | **Severity:** Medium | **Status:** Confirmed | **File:** [lib/auth.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/auth.ts#L6-L13)
  - **Issue:** While `JWT_SECRET` throws if missing when `NODE_ENV === 'production'`, line 12 provides a static hardcoded fallback string (`groundnut-super-secret-jwt-key-for-session-cookies-2026`) whenever `NODE_ENV !== 'production'`.
  - **How it could be exploited:** If a staging, preview, or self-hosted instance runs without `NODE_ENV=production` (e.g., custom `NODE_ENV=staging` or dev server exposed on a network) and without `JWT_SECRET` set, anyone who reads the repository can forge valid HS256 session cookies for any `userId`.
  - **Fix:** Require `JWT_SECRET` whenever `process.env.VERCEL_ENV` or non-local host is active, or generate a process-ephemeral random secret in local development instead of a static hardcoded string in source control.

- **SEC-006** | **Severity:** Low | **Status:** Confirmed | **File:** [lib/rate-limit.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/rate-limit.ts#L15-L83)
  - **Issue:** `rateLimitMap` stores entries indefinitely until the same identifier hits again after `resetAt`, with no periodic eviction or maximum size cap.
  - **How it could be exploited:** High-volume credential stuffing with rotating `clientIp:email` keys can steadily grow server memory in long-lived Node instances.
  - **Fix:** Prune expired entries periodically or use a bounded LRU map (with a max key limit).

- **SEC-007** | **Severity:** Low | **Status:** Confirmed | **File:** [lib/whatsapp.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/whatsapp.ts#L103,L149)
  - **Issue:** `buildStatementWhatsAppMessage` and `buildPaymentReminderWhatsAppMessage` fall back to a hardcoded business name (`'శ్రీ లక్ష్మి గ్రౌండ్‌నట్స్'`) when `data.businessName` is missing.
  - **How it could be exploited:** If a tenant's workspace name is omitted in any caller, another specific business name leaks into customer-facing WhatsApp messages, violating multi-tenant white-label isolation.
  - **Fix:** Require `businessName` from the current `Tenant` record and use a neutral fallback (e.g., `'Groundnut Trading'`) rather than a real business name.

### Batch 2 — Auth and Lib (Completed)

- **SEC-008** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/auth/password-reset.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/password-reset.ts#L31-L63)
  - **Issue:** `generatePasswordResetLinkAction` authorizes callers using `session.role !== 'ADMIN'` (legacy global role instead of `TenantMember.role`), checks `targetUser.memberships.some((m) => m.tenantId === session.tenantId)` without requiring `status: 'ACTIVE'` on the membership, returns the plaintext reset token/URL directly to the caller, and never checks whether `targetUser` is a `isPlatformAdmin` or belongs to additional tenants.
  - **How it could be exploited:**
    1. If a Platform Admin also holds a `TenantMember` record in a tenant workspace, that tenant's Admin can generate a password-reset link for the Platform Admin, receive the reset token in the action response, reset the Platform Admin's password, and compromise the entire multi-tenant SaaS platform.
    2. If a user belongs to multiple tenants (or a `SUSPENDED`/`INVITED` membership exists), a tenant Admin in Workspace A can take over the user's shared login credentials across Workspace B.
    3. A user whose `TenantMember.role` was downgraded to `DATA_ENTRY` while `User.role` remained `ADMIN` can still generate reset links.
  - **Fix:** Use `requireTenantAdmin()`, verify active tenant membership (`status: 'ACTIVE'`), explicitly forbid non-platform-admins from generating reset links for `isPlatformAdmin` users or users belonging to other active tenants (or require user email/out-of-band delivery rather than returning the secret token to an admin if multi-tenant), and verify `Tenant.status === 'ACTIVE'`.

- **SEC-009** | **Severity:** High | **Status:** Confirmed | **File:** [modules/auth/password-reset.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/password-reset.ts#L69-L76,L173-L214)
  - **Issue:** Password reset tokens are stored in plaintext in `password_reset_tokens.token`, and `completePasswordResetAction` checks `usedAt` outside the transaction (`validatePasswordResetToken`) before updating `where: { token: token.trim() }` inside `db.$transaction` without asserting `usedAt: null` and `expiresAt > now()` atomically. Also, `completePasswordResetAction` omits `tenantId` in `recordAuditLog`, lacks a password max-length cap, and `generatePasswordResetLinkAction` returns raw `err.message` on failure.
  - **How it could be exploited:**
    1. Concurrent requests submitting the same valid token can pass `validatePasswordResetToken` simultaneously (TOCTOU race) and execute multiple password updates.
    2. Database backups or read-only DB exposure reveals active plaintext reset tokens.
    3. Submitting huge passwords (no max length) causes excessive `bcrypt` CPU work or silent truncation beyond 72 bytes.
    4. Raw `err.message` can leak internal Prisma error strings to the caller.
  - **Fix:** Store SHA-256 hashes of reset tokens in DB, perform an atomic conditional `updateMany({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } })` inside `$transaction` checking `count === 1` and `user.isActive`, enforce max password length (e.g. 72–128 chars) in both `modules/auth/rules.ts` and `password-reset.ts`, and return sanitized error messages.

- **SEC-010** | **Severity:** Low | **Status:** Suspected (verify schema/user creation case normalization) | **File:** [modules/auth/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/queries.ts#L3-L7)
  - **Issue:** `getUserByEmail` queries `where: { email: email.toLowerCase() }` (case-sensitive in PostgreSQL), whereas `loginAction` queries `AuditLog` with `mode: 'insensitive'`. Also `getUserByEmail` returns full `User` rows including `passwordHash`.
  - **How it could be exploited:** If any user-creation or invitation flow stores mixed-case emails, `getUserByEmail` fails to find the user (breaking login/reset) or could allow case-variant duplicate users; callers of `getUserByEmail` could accidentally leak `passwordHash` if returned directly.
  - **Fix:** Normalize emails with `.trim().toLowerCase()` across all user/invitation creation paths and exclude `passwordHash` from generic user queries except an explicit credential-verification helper.

### Batch 3 — API Routes and `proxy.ts` (Completed)

- **SEC-011** | **Severity:** High | **Status:** Confirmed | **File:** [app/api/reports/export/route.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/api/reports/export/route.ts#L45-L48)
  - **Issue:** The CSV export route handler authorizes callers using `getSession()` + `session.role !== 'ADMIN'` instead of `requireTenantAdmin()`.
  - **How it could be exploited:** A user whose `TenantMember.role` is `DATA_ENTRY` (while `User.role` is `ADMIN`), or whose tenant is `SUSPENDED` / `DISABLED`, can still download all financial and management CSV reports (receivables, payables, profit, supplier/customer PII). Conversely, if `session.tenantId` is `undefined`, any downstream query not calling `getTenantContext()` could leak cross-tenant data (verified on reporting queries in Batch 11).
  - **Fix:** Replace `getSession()` + `session.role !== 'ADMIN'` with `await requireTenantAdmin()` (handling redirect/error cleanly as HTTP 401/403 JSON/text rather than HTML redirect) and explicitly validate `tab` against an allowlist enum instead of defaulting silently to `PROFIT`.

- **SEC-012** | **Severity:** Medium | **Status:** Confirmed | **File:** [app/api/cron/alerts/route.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/api/cron/alerts/route.ts#L14-L49)
  - **Issue:**
    1. When `NODE_ENV !== 'production'` and `CRON_SECRET` is unset, the route allows unauthenticated `GET`/`POST` execution of `syncAllAlerts()`.
    2. In `catch`, `error.message` is returned directly in the HTTP 500 JSON payload.
  - **How it could be exploited:** On staging/preview deployments lacking `CRON_SECRET`, anyone can trigger repeated alert synchronization and Web Push storms across all tenants; on errors, internal exception details may leak.
  - **Fix:** Require `CRON_SECRET` in all environments (never bypass bearer verification when unset) and return a generic 500 message without exposing `error.message`.

- **SEC-013** | **Severity:** Medium | **Status:** Confirmed | **File:** [proxy.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/proxy.ts#L10-L43)
  - **Issue:**
    1. Contains the same static fallback `JWT_SECRET` when `NODE_ENV !== 'production'` (see SEC-005).
    2. `publicRoutes` omits `/reset-password` and `/accept-invitation` (auth flows that unauthenticated users must access) and omits `/api/cron/alerts` (which authenticates via `Authorization: Bearer`, not cookies, so `proxy.ts` redirects unauthenticated cron requests to `/login` before reaching the route handler!).
    3. `proxy.ts` only checks JWT signature and `payload.expiresAt`, without checking `tokenVersion` or tenant status (relies on downstream Server Components/Actions calling `getSession()` / `getTenantContext()`).
  - **How it could be exploited:** Unauthenticated cron triggers fail with redirect to `/login`; password reset and invitation links fail for signed-out users; static fallback secret exposes non-production deployments to session forgery.
  - **Fix:** Remove hardcoded fallback secret, explicitly allow `/reset-password`, `/accept-invitation`, and `/api/cron/alerts` (which enforces its own Bearer auth) in `publicRoutes`, and ensure every downstream route/action enforces full DB-backed session and tenant checks.

### Batch 4 — Modules (`modules/ai/*` Core & Providers)

- **SEC-014** | **Severity:** High | **Status:** Confirmed | **File:** [modules/ai/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/actions.ts#L31-L45) & [modules/ai/service.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/service.ts#L404-L410) & [modules/ai/provider/openai.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/provider/openai.ts#L38-L45)
  - **Issue:**
    1. `sendAssistantMessageAction` passes `userRole: session.role` (legacy global `User.role`) instead of `tenantCtx.role` (`TenantMember.role`) to `askAssistant`.
    2. The client-supplied `history` (`ChatMessage[]`) is forwarded into `llmMessages` with no Zod validation on `role` or `content` length (`userMessage` is capped at 1,000 chars, `history` is uncapped).
  - **How it could be exploited:**
    1. A `DATA_ENTRY` member whose global `User.role` is `ADMIN` gains access to all 20 ADMIN financial AI tools (receivables, payables, profit, customer/supplier ledgers).
    2. A malicious client calling the server action directly can inject `{ role: 'system', content: '...' }` into `history` (forwarded verbatim to `OpenAIProvider`) or send multi-megabyte `history` payloads to exhaust tokens/quota and inject fake prior assistant/tool messages to steer LLM behavior.
  - **Fix:** Pass `userRole: tenantCtx.role`, validate `history` server-side with a strict Zod schema allowing only `'user' | 'assistant'` roles and bounding per-message and total character length (or persist/load conversation history server-side).

- **SEC-015** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/ai/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/actions.ts#L19-L24,L54-L62) & [modules/ai/provider/openai.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/provider/openai.ts#L79)
  - **Issue:** `sanitizeErrorMessage` only redacts messages matching a small keyword regex and returns raw `error.message` for everything else, while `OpenAIProvider` throws raw HTTP error response text from the upstream API (`${errorText}`).
  - **How it could be exploited:** Internal Prisma/database error details, upstream API configuration/account error payloads, or workspace error strings can leak to the client UI.
  - **Fix:** Throw sanitized errors in `OpenAIProvider` (matching `GeminiProvider`) and return a fixed allowlist of safe user-facing messages from `sendAssistantMessageAction`.

- **SEC-016** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/ai/service.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/service.ts#L387-L396)
  - **Issue:** AI Assistant 15 RPM rate limit uses the in-memory `rateLimitMap`, which does not persist across serverless instances or cold starts.
  - **How it could be exploited:** Concurrent requests across multiple serverless containers bypass the 15 RPM per-user AI quota limit, exhausting Gemini free-tier quota or driving up API costs.
  - **Fix:** Back AI rate limiting with PostgreSQL or Redis (similar to login rate limiting, or an atomic rate-limit table) if deployed across multiple serverless instances.

### Batch 5 — Modules (`modules/ai/tools/*` Part 1)

- **SEC-017** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/ai/tools/executor.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/executor.ts#L124-L137) & [modules/ai/tools/get-customer-history.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/get-customer-history.ts#L211-L216)
  - **Issue:** Every AI tool catches errors and returns raw `error.message` inside `AIToolResult.error`, and `executeAITool` forwards raw `error.message` into `record.error`, which `sendAssistantMessageAction` returns directly to the browser in `toolCalls`—bypassing `sanitizeErrorMessage`.
  - **How it could be exploited:** Triggering invalid inputs (e.g., malformed `dateFrom`/`dateTo` strings in `schemas.ts` or unexpected DB states) causes Prisma/PostgreSQL error strings (table/column names or query fragments) to be returned directly in the `toolCalls` payload to the client.
  - **Fix:** Sanitize errors inside `executeAITool` (and in individual tools) so internal DB/Prisma errors are logged server-side only and never returned in `toolCalls[i].error`.

- **SEC-018** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/ai/types.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/types.ts#L30-L36) & [modules/ai/tools/get-customer-history.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/get-customer-history.ts#L31-L103)
  - **Issue:** `AIToolContext.tenantId` is typed as optional (`tenantId?: string`). Tools such as `getCustomerHistoryTool` pass `tenantId: context.tenantId` directly into Prisma `where` clauses without asserting `context.tenantId` is non-empty. Also `schemas.ts` accepts arbitrary unvalidated `startDate`/`endDate`/`dateFrom`/`dateTo` strings.
  - **How it could be exploited:** If `executeAITool` is ever invoked with an incomplete `AIToolContext` (`tenantId === undefined`), Prisma treats `{ tenantId: undefined }` as an omitted filter and reads across all tenants. Invalid date strings produce `Invalid Date` errors in Prisma.
  - **Fix:** Make `tenantId: string` required in `AIToolContext`, guard `if (!context.tenantId) throw ...` inside `executeAITool`, and validate ISO date formats with Zod in `schemas.ts`.

### Batch 6 — Modules (`modules/ai/tools/*` Part 2)

- **SEC-019** | **Severity:** Low (Verified Mitigated Downstream — Defense-in-Depth) | **Status:** Confirmed | **File:** [modules/ai/tools/get-processing-analysis.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/get-processing-analysis.ts#L28) & [modules/ai/tools/get-realized-profit.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/get-realized-profit.ts#L29)
  - **Issue:** `getProcessingAnalysisTool` calls `getProcessingRunById(input.processingId)`, `getRealizedProfitTool` calls `getPurchaseProfitability(input.purchaseId)`, and `getSupplierHistoryTool` calls `getFarmerProcurementProfile(targetSupplierId)` without explicitly forwarding `context.tenantId` (unlike `getPurchaseProfitDetailTool`). Downstream domain helpers in `modules/processing/queries.ts`, `modules/procurement/profitability.ts`, and `modules/procurement/queries.ts` enforce `tenantId` via `getTenantContext()` or parameter, preventing cross-tenant access in authenticated web requests.
  - **How it could be exploited:** If these tools are ever invoked outside a Next.js request session (e.g., background jobs or scripts where `getTenantContext()` fails or relies on fallback), failing to thread `context.tenantId` creates fragile implicit cookie coupling.
  - **Fix:** Always require and explicitly pass `context.tenantId` to every domain lookup called from AI tools.

- **Note on SEC-017 & SEC-018:** Raw `error.message` propagation and optional `context.tenantId` reliance also affect `get-overdue-payments.ts`, `get-payment-history.ts`, `get-processing-analysis.ts`, `get-processing-summary.ts`, `get-procurement-summary.ts`, `get-purchase-profit-detail.ts`, `get-purchase-summary.ts`, `get-realized-profit.ts`, `get-sales-summary.ts`, and `get-stock-traceability.ts`.

### Batch 7 — Modules (`modules/ai/tools/*` Part 3, `modules/alerts/*`, `modules/audit/diff.ts`)

- **SEC-020** | **Severity:** High | **Status:** Confirmed | **File:** [modules/alerts/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/actions.ts#L110-L137) & [modules/alerts/push.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/push.ts#L139-L143)
  - **Issue:** `savePushSubscriptionAction` accepts any non-empty `sub.endpoint` string from any authenticated user without validating that it is a legitimate HTTPS Web Push service URL (no protocol/host/private-IP checks), and `upsert({ where: { endpoint: sub.endpoint }, update: { userId: session.userId, ... } })` silently reassigns ownership of an existing endpoint row to the caller.
  - **How it could be exploited:**
    1. **Server-Side Request Forgery (SSRF):** An authenticated user (including `DATA_ENTRY`) can save an internal/private URL (e.g., cloud metadata IP, localhost service, or arbitrary external webhook) as `sub.endpoint` and invoke `sendTestPushNotificationAction` to force the server to issue outbound HTTP POST requests via `webpush.sendNotification`.
    2. **Cross-user subscription hijack:** Any user submitting an endpoint URL already registered to another user overwrites `userId` on that record, hijacking/disrupting their push registration.
  - **Fix:** Validate `sub.endpoint` with `new URL(...)` requiring `https:`, disallow private/loopback/link-local hostnames/IPs (or restrict to known browser push hosts like `*.push.services.mozilla.com`, `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`, `web.push.apple.com`), and scope endpoint ownership safely (`findFirst` + reject if owned by another `userId`, or key by `(userId, endpoint)`).

- **SEC-021** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/alerts/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/actions.ts#L11-L169) & [modules/alerts/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/queries.ts#L10-L53)
  - **Issue:** Alert actions (`markAlertAsReadAction`, `markAllAlertsAsReadAction`, `updateNotificationPreferencesAction`, `savePushSubscriptionAction`, `removePushSubscriptionAction`, `getVapidPublicKeyAction`, `sendTestPushNotificationAction`) use `requireAuth()` instead of `getTenantContext()`. `updateNotificationPreferencesAction` omits `tenantId` in `recordAuditLog`, logs `session.role` instead of tenant role, and accepts unvalidated `NotificationPreferences` without Zod parsing. `getUserAlerts` / `getAlertSummary` filter by `userId` without `tenantId`.
  - **How it could be exploited:** Users whose tenant is `SUSPENDED` / `DISABLED` or whose membership was deactivated can still access/modify alerts, preferences, and send push notifications; if a user changes tenants, alerts from an old tenant remain visible.
  - **Fix:** Enforce `getTenantContext()` in all alert actions/queries, validate `NotificationPreferences` with Zod booleans, and filter `BusinessAlert` queries by `tenantId`.

- **SEC-022** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/alerts/push.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/push.ts#L28-L62)
  - **Issue:** When `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` environment variables are missing, `ensureVapidConfig()` generates and stores `VAPID_PRIVATE_KEY` in plaintext inside the shared `system_settings` database table, and permanently caches `vapidConfigured = true` in module state.
  - **How it could be exploited:** Any DB read leak exposes the shared VAPID private key, and rotating keys in DB/env requires restarting all serverless instances.
  - **Fix:** Require `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` via server environment variables in production instead of storing private keys in `system_settings`.

- **Note on SEC-017, SEC-018 & SEC-019:** `get-supplier-history.ts` calls `getFarmerProcurementProfile(targetSupplierId)` without passing `context.tenantId` (must verify `modules/procurement/queries.ts`); `get-supplier-history.ts`, `get-supplier-payables.ts`, `get-tasks-due.ts`, and `get-unsold-stock-value.ts` propagate raw `error.message`.

### Batch 8 — Modules (`modules/audit/*`, `modules/contacts/*`, `modules/finance/actions.ts`, `follow-up-actions.ts`)

- **SEC-023** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/finance/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/finance/actions.ts#L173-L226)
  - **Issue:** `recordExpensePaymentAction` reads `expense.amountDue`, validates `paymentAmount <= currentDue`, creates an `ExpensePayment`, and updates `amountPaid` / `amountDue` inside a default `READ COMMITTED` transaction without locking the `Expense` row or using an atomic conditional update.
  - **How it could be exploited:** Two concurrent requests (or double-clicks / parallel API calls) paying the remaining balance of the same expense both read the initial `amountDue`, both pass the balance check, and both insert `ExpensePayment` rows—causing overpayment, negative/inconsistent balance state (`SUM(payments) > amount`), and lost-update corruption on `amountPaid`.
  - **Fix:** Use an atomic conditional update inside `db.$transaction`: `updateMany({ where: { id: expense.id, tenantId: context.tenantId, amountDue: { gte: paymentAmount } }, data: { amountPaid: { increment: paymentAmount }, amountDue: { decrement: paymentAmount } } })` and assert `count === 1`, or acquire a `SELECT ... FOR UPDATE` row lock before checking balance and computing status.

- **SEC-024** | **Severity:** High | **Status:** Confirmed | **File:** [modules/finance/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/finance/actions.ts#L263-L439)
  - **Issue:** `recordMillPaymentAction` lacks Zod input validation and ownership checks:
    1. Does not validate `paymentMethod` against the enum (`CASH | UPI | BANK_TRANSFER`) or `paymentDateStr` validity (and defaults missing payment date to `now()` contrary to the confirmed mandatory payment-date rule).
    2. Does not check `Number.isFinite(amount)` or verify that `amount` does not exceed the external mill's actual incurred balance due.
    3. Accepts arbitrary `contactId` from `formData` without calling `assertTenantOwnership` and silently ignores cross-tenant `processingId` while embedding it into `notePayload`.
    4. Matches existing mill expenses using `contains: millName` (case-insensitive), which can collide across similarly named mills (e.g., `"Sai Mill"` matching `"Sai Mill 2"`), and lacks concurrency locking.
  - **How it could be exploited:** Users can submit invalid enums/dates causing unhandled server errors, record payments exceeding actual mill liabilities (or `Infinity`), link cross-tenant `contactId`/`processingId` metadata, or settle unrelated mills' tasks via substring matching.
  - **Fix:** Parse inputs with a strict Zod schema (validating date, finite positive amount, and payment method), run `assertTenantOwnership` on `contactId` and `processingId`, link mill expenses by `externalMillContactId` rather than `contains: millName`, and enforce balance limits with row locking.

- **SEC-025** | **Severity:** High | **Status:** Confirmed | **File:** [modules/audit/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/audit/queries.ts#L6-L15)
  - **Issue:** `getAuditLogs` only calls `getTenantContext()` (not `requireTenantAdmin()`) and accepts an optional `filters.tenantId` override (`const tenantId = filters.tenantId || context.tenantId`) without checking `isPlatformAdmin` or verifying tenant access.
  - **How it could be exploited:** Any caller or server path passing `filters.tenantId` can read another business's full `AuditLog` (user emails, entity names, amounts, action descriptions), and `DATA_ENTRY` users are not blocked inside `getAuditLogs` itself.
  - **Fix:** Enforce `await requireTenantAdmin()` inside `getAuditLogs` and ignore `filters.tenantId` unless explicitly invoked by an authorized Platform Admin routine.

- **SEC-026** | **Severity:** High | **Status:** Confirmed | **File:** [modules/contacts/share.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/contacts/share.ts#L10-L136,L224,L266)
  - **Issue:** Multiple defects in public contact passbook share links:
    1. `getPublicStatementData(token)` does not select or enforce `contact.tenant.status === 'ACTIVE'`, leaving public financial statements accessible for `SUSPENDED` or `DISABLED` tenants.
    2. Tokens with `shareTokenCreatedAt === null` never expire, and `getOrCreateContactShareToken` returns an existing expired (>90 days) token without rotating it.
    3. Lines 224 and 266 expose internal `pay.notes` directly as `reference` on the public unauthenticated passbook page, contradicting the rule to exclude internal notes.
    4. `isCustomer` / `isFarmer` logic omits `TRADER` (classified as farmer) and excludes farmer purchases when `contactType === 'BOTH'`.
    5. `getOrCreateContactShareToken` and `rotateContactShareTokenAction` do not restrict `DATA_ENTRY` from sharing/revoking financial statement URLs (clarify role policy if needed).
  - **How it could be exploited:** Public statement links continue leaking transaction history after a tenant is suspended/disabled, internal payment notes (potentially containing staff remarks or internal references) are exposed publicly without login, and `BOTH` contacts receive incomplete statements.
  - **Fix:** Require `contact.tenant.status === 'ACTIVE'`, treat `shareTokenCreatedAt === null` as expired/rotate automatically in `getOrCreateContactShareToken`, omit `pay.notes` from public statements (expose only non-sensitive payment method/date/reference or safe receipt ref), and explicitly handle `BOTH` and `TRADER` contacts.

- **SEC-027** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/contacts/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/contacts/actions.ts#L91-L157,L250-L295)
  - **Issue:** `updateContactAction` does not check for duplicate `phone` numbers within the tenant (unlike `createContactAction`), and `deleteContactAction` does not check `externalMillRuns` (`Processing.externalMillContactId`) or `expenses` before deleting a contact.
  - **How it could be exploited:** Editing a contact can create duplicate phone numbers, or deleting an external mill contact could fail with an unhandled constraint or orphan processing links.
  - **Fix:** Enforce tenant-scoped phone uniqueness check in `updateContactAction` and check `externalMillRuns` count in `deleteContactAction`.

- **SEC-028** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/finance/follow-up-actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/finance/follow-up-actions.ts#L20-L234)
  - **Issue:** `updatePromisedDateAction` and `updateFollowUpDateAction` silently return `{ success: true }` even when `updateMany` matches 0 rows (invalid or cross-tenant `targetId`), and none of the follow-up actions record an `AuditLog` entry.
  - **How it could be exploited:** Fails silently on tampered IDs and leaves promised payment date modifications un-audited.
  - **Fix:** Check `result.count === 0` and return an error, and log changes via `recordAuditLog`.

### Batch 9 — Modules (`modules/finance/*`, `modules/inventory/*` Part 1, `modules/processing/actions.ts`)

- **SEC-029** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/processing/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/processing/actions.ts#L285-L490)
  - **Issue:** `completeProcessingRunAction` checks `currentRun.status === 'COMPLETED'` inside a default `READ COMMITTED` transaction, deducts raw stock, creates output `Stock` rows, and only updates `status: 'COMPLETED'` at the very end without atomically claiming the run with `updateMany({ where: { id: processingId, tenantId: context.tenantId, status: { not: 'COMPLETED' } }, data: { status: 'COMPLETED' } })` first. Similarly, `addProcessingOutputAction` and `deleteProcessingOutputAction` check `run.status === 'COMPLETED'` outside any transaction.
  - **How it could be exploited:** Two concurrent requests (or double-clicks) to `completeProcessingRunAction` on an in-progress run where sufficient raw stock remains both read `status !== 'COMPLETED'`, both deduct raw stock twice, and both mint duplicate processed kernel/husk `Stock` rows—corrupting inventory and creating phantom stock. Concurrent `addProcessingOutputAction`/`deleteProcessingOutputAction` calls can also mutate outputs while a run is completing, and `deleteProcessingOutputAction` leaves no audit log.
  - **Fix:** Inside `db.$transaction`, atomically transition `status` first using `tx.processing.updateMany({ where: { id: processingId, tenantId: context.tenantId, status: { not: 'COMPLETED' } }, data: { status: 'COMPLETED' } })` and abort if `count === 0`; also wrap `addProcessingOutputAction` and `deleteProcessingOutputAction` in transactions that lock/verify the run isn't completed and record audit logs on deletion.

- **SEC-030** | **Severity:** High | **Status:** Confirmed | **File:** [modules/inventory/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/actions.ts#L142-L182)
  - **Issue:** `recordStockMovementAction` atomically decrements the source `Stock` row, but when adding stock to an existing destination row (`destExisting`), it reads `destExisting.quantityKg` and performs a non-atomic overwrite (`quantityKg: Number(destExisting.quantityKg) + quantityKg`). It also merges rows solely by `(storageLocationId, variety, quality, sizeGrade, status)`, overwriting `referenceBagWeightKg` and losing distinct purchase-lot origin (`sourcePurchaseId` / `sourceProcessingOutputId`).
  - **How it could be exploited:** Concurrent stock transfers into the same destination room suffer a lost-update race condition that silently destroys stock quantity, and merging distinct lots violates the confirmed raw reference bag weight preservation rule.
  - **Fix:** Use atomic `{ increment: quantityKg }` when updating destination stock (or lock `destExisting` with `SELECT ... FOR UPDATE`), and preserve separate lots (or match on `sourcePurchaseId`, `sourceProcessingOutputId`, and `referenceBagWeightKg`) so reference bag weights and traceability are never mixed.

- **SEC-031** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/inventory/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/actions.ts#L225-L569) & [modules/inventory/rules.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/rules.ts#L20-L56)
  - **Issue:**
    1. Admin-only actions (`adjustStockAction`, `recordMarketPriceAction`, `updateMarketPriceAction`, `deleteMarketPriceAction`) bypass `context.role !== 'ADMIN'` when `context.isPlatformAdmin` is true (see SEC-002).
    2. Numeric Zod schemas (`quantityKg`, `minPricePerBag`, `maxPricePerBag`) use `.positive()` without `.finite()`, and `effectiveDate` has no date validity check (`new Date(invalid)`).
    3. Raw `err.message` is returned to clients on unexpected errors in `recordStockMovementAction`, `adjustStockAction`, and market-price actions.
  - **How it could be exploited:** Invalid date strings or `Infinity` trigger unhandled Prisma errors whose messages leak to the client UI.
  - **Fix:** Enforce `.finite()` and bounded ranges on numbers, validate date strings in Zod, remove `!context.isPlatformAdmin` role bypass, and return sanitized error messages.

- **SEC-032** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/inventory/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/queries.ts#L5-L55)
  - **Issue:** `syncExistingPurchasesToStock` (invoked by `ensureDefaultStorageLocation`) mutates the DB by creating default storage locations and backfilling `Stock` rows without setting `referenceBagWeightKg` (causing raw lots bought at 40/42/45kg to fall back to 43kg).
  - **How it could be exploited / Triggered:** Calling `ensureDefaultStorageLocation` from read/render paths violates read/write separation and mis-calculates equivalent bags for custom-weight lots.
  - **Fix:** Ensure `ensureDefaultStorageLocation` is only invoked from explicit setup/write paths (never GET renders) and copy `p.referenceBagWeightKg` when creating `Stock`.

### Batch 10 — Modules (`traceability.ts`, `processing/*`, `procurement/*` Part 1)

- **SEC-033** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/procurement/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L345-L445,L457-L661)
  - **Issue:**
    1. Both `recordPurchasePaymentAction` and `allocateSupplierPaymentAction` check `amount <= purchase.amountDue` inside a default `READ COMMITTED` transaction without row locking (`SELECT ... FOR UPDATE`) or conditional atomic balance guards, and then overwrite `amountPaid` using `tx.purchasePayment.aggregate(...)` and clamp `Math.max(0, totalAmount - newPaid)`.
    2. In `allocateSupplierPaymentAction` (`manualAllocationsJson`, lines 491–501): `totalManual` sums raw `Number(a.amount || 0)` across all elements, then the loop silently skips elements with `alloc.amount <= 0` (`if (alloc.amount <= 0) continue`)! Also lacks `JSON.parse` array/object validation, lacks `isFinite` check on `amount`, lacks `paymentMethod` enum validation, defaults empty `paymentDate` to `new Date()` (contrary to mandatory payment-date rule), does not verify `supplierId` ownership, records no `AuditLog`, and does not update linked `PAY_SUPPLIER` tasks.
  - **How it could be exploited:**
    1. Concurrent payment submissions on the same purchase/supplier pass the balance check simultaneously, creating duplicate `PurchasePayment` rows that exceed `totalAmount` while clamping `amountDue` to `0`.
    2. An ADMIN (or anyone via forged manual JSON if role bypassed) passing `[{ purchaseId: P1, amount: 2000 }, { purchaseId: P2, amount: -1000 }]` with `amount = 1000` passes `totalManual === amount`, skips `P2`, and records ₹2,000 paid against `P1` while pretending only ₹1,000 was paid.
  - **Fix:** Lock target `Purchase` rows with `SELECT ... FOR UPDATE` inside `$transaction` (or conditional `updateMany` asserting `amountDue >= paymentAmount`), validate `allocateSupplierPaymentAction` and `manualAllocations` with a strict Zod schema requiring positive finite `amount` per allocation (`> 0`), require explicit `paymentDate` and valid `paymentMethod`, verify `supplierId` ownership, and record `AuditLog` + task sync.

- **SEC-034** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/procurement/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L47-L163,L302-L305) & [modules/procurement/rules.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/rules.ts#L59-L100)
  - **Issue:**
    1. Numeric fields in `procurement/rules.ts` (`totalWeightKg`, `referenceBagWeightKg`, `ratePerBag`, `weightKg` per physical bag) lack `.finite()` / upper bounds, and `physicalBags` array lacks a max length cap.
    2. `createPurchaseAction` accepts any `referenceBagWeightKg` (defaulting to `'43'` even when `stockState === 'PROCESSED'`, instead of enforcing `50` KG for processed purchases).
    3. Invalid date strings in `purchaseDate` / `tripDate` / `paymentDate` are not rejected by Zod before `new Date(...)`.
    4. Raw `err.message` is returned in `createPurchaseAction`, `recordPurchasePaymentAction`, `allocateSupplierPaymentAction`, `createProcurementTripAction`, and `updateProcurementTripAction`.
  - **How it could be exploited:** `Infinity` or huge `physicalBags` JSON arrays or invalid dates trigger unhandled DB/memory errors and leak `err.message` strings to the client.
  - **Fix:** Add `.finite()` and sensible max caps (and array max length) to Zod schemas, validate ISO dates, enforce `50` KG for `PROCESSED` purchases per confirmed business rules (or clarify if exceptions exist), and sanitize error messages.

- **Note on SEC-019:** `modules/processing/queries.ts` (`getProcessingRuns`, `getProcessingRunById`) strictly scopes queries by `getTenantContext().tenantId` — clearing the cross-tenant IDOR concern on `getProcessingRunById` (though `getProcessingAnalysisTool` should still pass `context.tenantId` explicitly).

### Batch 10B — Modules (`procurement/*` Completed & `reporting/rules.ts`)

- **SEC-035** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/procurement/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L928-L1159)
  - **Issue:** `settleTripHamaliAction` checks `exp.amountDue > 0` inside a default `READ COMMITTED` transaction without row locking (`SELECT ... FOR UPDATE`) or conditional atomic `updateMany` guards, and creates both `ExpensePayment` and `WorkerPayment` rows in a loop. Also pre-fills missing `paymentDate` with today's date before Zod validation (violating mandatory payment date) and returns raw `err.message`.
  - **How it could be exploited:** Two concurrent settlement requests (e.g., double-click or simultaneous admin/staff settlement) both read `amountDue > 0`, both insert `ExpensePayment` and `WorkerPayment` records—double-paying worker wages in the ledger and corrupting expense balances.
  - **Fix:** Inside `$transaction`, claim each pending `Expense` with an atomic conditional update (`where: { id: exp.id, tenantId: context.tenantId, amountDue: { gte: payAmt } }`) checking `count === 1` before creating `ExpensePayment` and `WorkerPayment`, and require explicit `paymentDate` from user input.

- **SEC-036** | **Severity:** High | **Status:** Confirmed | **File:** [modules/procurement/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L1161-L1294)
  - **Issue:** `updatePurchaseBagsAction` overwrites `Stock` (`tx.stock.updateMany({ where: { sourcePurchaseId: purchase.id, tenantId: context.tenantId }, data: { quantityKg: totalWeightKg, equivalentBags } })`) with the full revised purchase weight without checking whether any stock from that purchase has already been transferred (creating multiple `Stock` rows), processed, or sold, and without checking if `totalAmount` falls below `amountPaid`. Also lacks Zod `.finite()` / array-length validation on `physicalBags`.
  - **How it could be exploited:** Editing bag weights on a purchase whose stock was partially/fully processed, moved, or sold resets every linked `Stock` lot back to the full `totalWeightKg`—creating phantom stock (or multiplying stock across rooms) and corrupting supplier overpayment balances (`amountPaid > totalAmount` clamped to `amountDue: 0`).
  - **Fix:** Block or adjust by delta only on unconsumed/untransferred stock lots (requiring `ADMIN` override if stock has moved/processed/sold, never resetting `quantityKg` blindly across multiple `Stock` rows), prevent reducing `totalAmount` below `amountPaid` (or surface overpayment explicitly), and validate `physicalBags` with Zod (`finite()`, bounded array size).

- **SEC-037** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/procurement/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L807-L926)
  - **Issue:** `updateProcurementTripStatusAction` lacks runtime Zod validation for `status` and returns raw `err.message`; `linkPurchaseToTripAction` and `linkExpenseToTripAction` do not write `AuditLog` entries and return raw `err.message`.
  - **How it could be exploited:** Unvalidated `status` triggers raw Prisma errors returned to clients; trip linking/unlinking lacks auditability.
  - **Fix:** Validate `status` with `z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED'])`, add `recordAuditLog` calls to link/unlink actions, and return sanitized error messages.

- **Note on SEC-019:** Verified that `modules/procurement/profitability.ts` (`getPurchaseProfitability`) and `modules/procurement/queries.ts` (`getFarmerProcurementProfile`, `getVillagesProcurementSummary`) enforce `tenantId` via parameter or `getTenantContext()`.

### Batch 11 & 12 — Modules Completed (`reporting/*`, `sales/*`, `settings/*`, `tasks/*`, `tenants/*`, `users/*`, `varieties/*`, `workforce/*`)

- **SEC-038** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/sales/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/actions.ts#L406-L495,L660-L873)
  - **Issue:**
    1. `recordSalePaymentAction` and `allocateCustomerPaymentAction` check `paymentAmount <= sale.amountDue` inside a default `READ COMMITTED` transaction without row locking (`SELECT ... FOR UPDATE`) or conditional atomic balance guards, then sum `SalePayment` rows and clamp `Math.max(0, totalAmount - newTotalPaid)`.
    2. In `allocateCustomerPaymentAction` (`manualAllocationsJson`), `totalManual` sums raw `Number(a.amount || 0)`, then the allocation loop skips `if (alloc.amount <= 0) continue`. Also lacks Zod validation for `manualAllocationsJson`, `isFinite(amount)`, `paymentMethod`, and explicit mandatory `paymentDate` (defaults empty to today).
  - **How it could be exploited:**
    1. Concurrent customer payment requests pass the balance check simultaneously, creating duplicate `SalePayment` rows exceeding `totalAmount` while clamping `amountDue` to `0`.
    2. Passing mixed positive/negative amounts in `manualAllocationsJson` (e.g., `+5000` and `-4000` for `amount = 1000`) passes `totalManual === amount`, skips the negative entry, and records ₹5,000 paid while paying ₹1,000.
  - **Fix:** Lock target `Sale` rows with `SELECT ... FOR UPDATE` inside `$transaction` (or atomic conditional `updateMany`), validate `allocateCustomerPaymentAction` and `manualAllocations` with Zod enforcing positive finite `amount > 0` per item, require explicit `paymentDate` and valid `paymentMethod`, and record `AuditLog`.

- **SEC-039** | **Severity:** Critical | **Status:** Confirmed | **File:** [modules/tenants/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tenants/actions.ts#L384-L495)
  - **Issue:** In `acceptTenantInvitationAction`:
    1. When an invitation's email already exists in `users`, accepting the invitation overwrites `User.name`, `User.passwordHash`, sets `isActive: true`, and increments `tokenVersion` on the global `User` row—without checking `isPlatformAdmin` or whether the user belongs to another tenant.
    2. `invitation` is checked outside `$transaction`, and `tx.tenantInvitation.update` matches `{ id: invitation.id }` without `{ acceptedAt: null }` (TOCTOU race allowing concurrent double acceptance).
    3. `acceptInvitationSchema` uses a weak `min(6)` password rule with no complexity or max-length limits, and `resendInvitationAction` leaves previous active invitation tokens valid.
  - **How it could be exploited:** If a tenant invitation is created for an email belonging to an existing user in another tenant (or a Platform Admin), whoever holds/receives the invitation link can overwrite that existing account's password and take over their account across workspaces. Concurrent submissions can also accept an invite twice.
  - **Fix:** Reject or require explicit authenticated confirmation when inviting an email that already belongs to an active user (never silently overwrite an existing user's password via an unauthenticated invite link, especially never for `isPlatformAdmin`), atomically claim `acceptedAt: null` inside `$transaction`, enforce the 8+ char alphanumeric/max-length password policy, and revoke prior pending invites on resend.

- **SEC-040** | **Severity:** High | **Status:** Confirmed | **File:** [modules/users/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/users/actions.ts#L168-L508) & [modules/users/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/users/queries.ts#L15-L76)
  - **Issue:**
    1. Tenant-admin user management actions (`updateUserAction`, `toggleUserStatusAction`, `resetPasswordAction`, `deleteUserAction`) check `tenantMember` membership in `context.tenantId` and then mutate the global `User` record (`name`, `role`, `isActive`, `passwordHash`) without checking `targetUser.isPlatformAdmin` or whether `targetUser` belongs to other tenants.
    2. `getAllUsers`, `getUserById`, and `getActiveAdminCount` only call `getTenantContext()` (not `requireTenantAdmin()`), and `getActiveAdminCount` fails to filter `TenantMember.status === 'ACTIVE'`.
  - **How it could be exploited:**
    1. If a Platform Admin (or a multi-tenant user) is a member of Tenant A, Tenant A's Admin can reset their password via `resetPasswordAction` and compromise the Platform Admin account or access Tenant B.
    2. A suspended ADMIN membership (`TenantMember.status = 'SUSPENDED'` with `user.isActive = true`) inflates `getActiveAdminCount()`, allowing the sole remaining active Admin to be disabled.
  - **Fix:** Forbid tenant Admins from modifying/resetting/disabling `isPlatformAdmin` users or users belonging to multiple tenants, move role/active state cleanly to `TenantMember`, enforce `requireTenantAdmin()` in user queries, and require `status: 'ACTIVE'` in `getActiveAdminCount()`.

- **SEC-041** | **Severity:** High | **Status:** Confirmed | **File:** [modules/varieties/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/varieties/queries.ts#L5-L108) & [modules/varieties/seeds.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/varieties/seeds.ts#L86-L152)
  - **Issue:** `getVarieties`, `getVarietyUsageStats`, and `ensureDefaultVarieties` take `tenantId?: string | null` as an optional parameter and do **not** call `getTenantContext()`. When `tenantId` is omitted or `null`, `whereClause` becomes `{}` and `ensureDefaultVarieties` queries `db.purchase` and `db.stock` across **all tenants**, inserting cross-tenant historical variety names globally (`tenantId: null`), while `getVarietyUsageStats` aggregates KG totals across all businesses. Also `getVarieties` mutates the DB during read operations.
  - **How it could be exploited:** Any caller omitting `tenantId` exposes all tenants' custom variety names and aggregated purchase/stock KG statistics across tenant boundaries.
  - **Fix:** Require `tenantId` via `getTenantContext()` inside `getVarieties`, `getVarietyUsageStats`, and `ensureDefaultVarieties` (never allow `{}` across all tenants), and move default variety seeding out of read queries into tenant creation.

- **SEC-042** | **Severity:** High | **Status:** Confirmed | **File:** [modules/sales/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/actions.ts#L513-L658)
  - **Issue:** `recordSalesReturnAction` checks `alreadyReturnedKg` inside a `READ COMMITTED` transaction without locking `Sale` / `SaleItem`, overwrites destination `existingStock.quantityKg` non-atomically (`Number(existingStock.quantityKg) + data.quantityKg` instead of `{ increment }`), and computes `returnNumber` via `count` without collision handling.
  - **How it could be exploited:** Concurrent return submissions for the same line item both pass the delivered-quantity check, creating phantom returned stock and double-deducting the sale total.
  - **Fix:** Lock the `Sale` row (`SELECT ... FOR UPDATE`) at the start of `$transaction`, use atomic `{ increment: data.quantityKg }` on `existingStock`, and validate `quantityKg` with `.finite()`.

- **SEC-043** | **Severity:** High | **Status:** Confirmed | **File:** [modules/sales/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/actions.ts#L76-L85,L135-L177) & [modules/sales/rules.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/rules.ts#L22-L56)
  - **Issue:** `createSaleAction` does not verify that a client-supplied `item.stockId` matches `item.storageLocationId`, `item.stockState`, `item.variety`, and `item.quality`, allows overriding the 50 KG standard on `PROCESSED` sales, and omits `.finite()` and date validation in `sales/rules.ts`.
  - **How it could be exploited:** Submitting a mismatched `stockId` (e.g., a `HUSK` or `RAW` lot) in `itemsJson` deducts that lot while recording a `PROCESSED` kernel sale from another godown.
  - **Fix:** Verify `stock.storageLocationId`, `stock.status`, `stock.variety`, and `stock.quality` match the line item (or derive them from the locked `stock` record), enforce 50 KG for `PROCESSED` sales, and add `.finite()` and date validation in Zod.

- **SEC-044** | **Severity:** High | **Status:** Confirmed | **File:** [modules/reporting/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/reporting/queries.ts#L1-L2394)
  - **Issue:**
    1. All 18 management reporting queries call `getTenantContext()` instead of `requireTenantAdmin()`.
    2. Line 2170 (`getProcessingOutputReport`) filters `ProcessingOutput` with `{ variety: ... }`, even though `ProcessingOutput` has no `variety` column in `prisma/schema.prisma` (variety resides on `processing.sourceStock`), causing a runtime Prisma validation failure if the `variety` filter is supplied.
  - **How it could be exploited:** Any Server Component, API route, or future caller invoking reporting queries without a separate role check exposes sensitive financial P&L, receivables, and payables to `DATA_ENTRY` users.
  - **Fix:** Enforce `requireTenantAdmin()` at the entry of financial/management reporting queries (while keeping explicit operational-only non-financial helpers for the 2 `DATA_ENTRY`-accessible AI volume summaries).

- **SEC-045** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/tenants/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tenants/actions.ts#L212-L302,L509-L625)
  - **Issue:**
    1. `updateTenantProfileAction` and `createTenantInvitationAction` lack Zod validation (numeric bag weights can be negative/`Infinity`; email/role unvalidated).
    2. `deleteTenantAction` hardcodes `tenantId: 'tenant-primary-001'` for the final `AuditLog` entry (failing with FK error if that ID does not exist, even though `AuditLog.tenantId` is nullable) and omits explicit cleanup of newer tables (`physicalBag`, `variety`, `notificationPreference`, `pushSubscription`, `passwordResetToken`), relying on partial `Cascade` rules alongside non-cascading FKs across tenant tables in `prisma/schema.prisma`.
  - **How it could be exploited:** Invalid inputs cause Prisma errors; deleting a tenant fails on FK constraints or leaves orphaned records if `tenant-primary-001` doesn't exist or FKs block cascade deletion.
  - **Fix:** Validate inputs with Zod, delete all tenant-scoped tables in dependency-safe order within `$transaction`, and allow `tenantId: null` for platform-level tenant-deletion audit logs.

- **SEC-046** | **Severity:** Medium | **Status:** Confirmed | **File:** [modules/tasks/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tasks/actions.ts#L53-L280) & [modules/tasks/queries.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tasks/queries.ts#L397-L644) & [modules/workforce/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/workforce/actions.ts#L105-L195)
  - **Issue:**
    1. `tasks/actions.ts` lacks runtime Zod validation on `updateTaskStatusAction(status)`, lacks date validation in `tasks/rules.ts`, and returns raw `err.message`.
    2. `getDashboardOperations` and `getRecentActivity` (`modules/tasks/queries.ts`) return monetary amounts (`totalAmount`, `amountDue`, `processingCost`, payment amounts) while only calling `getTenantContext()`.
    3. `workforce/actions.ts` (`updateWorkerAction`, `toggleWorkerStatusAction`) ignore `updateMany` `count === 0` (writing an `AuditLog` even if `id` belongs to another tenant) and `toggleWorkerStatusAction` writes no `AuditLog`; `workforce/rules.ts` lacks `.finite()` and date validation.
  - **How it could be exploited:** Invalid dates/enums leak Prisma errors; `updateWorkerAction` creates spurious audit entries for invalid/cross-tenant IDs; any non-admin page calling `getDashboardOperations`/`getRecentActivity` leaks financial amounts.
  - **Fix:** Enforce Zod date/`.finite()` validation, check `count > 0` before logging updates in `workforce/actions.ts`, add audit logging to `toggleWorkerStatusAction`, and sanitize errors.

- **SEC-047** | **Severity:** Low | **Status:** Confirmed | **File:** [modules/settings/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/settings/actions.ts#L19-L80) & [modules/varieties/actions.ts](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/varieties/actions.ts#L19-L285)
  - **Issue:** `updateReferenceBagWeightsAction` lacks `Number.isFinite(...)` and bounds checks; `createVarietyAction` / `updateVarietyAction` lack Zod length bounds and return raw `err.message`.
  - **How it could be exploited:** Extreme numeric values (`Infinity`) or oversized strings trigger Prisma errors and leak raw error text.
  - **Fix:** Validate with Zod bounded finite numbers/strings and return sanitized error messages.

### Batch 13 — App Pages (`app/(auth)/*`, `alerts`, `assistant`, `audit`, `layout.tsx`)

- **SEC-048** | **Severity:** Medium | **Status:** Confirmed | **File:** [app/(dashboard)/alerts/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/alerts/page.tsx#L8-L21), [app/(dashboard)/assistant/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/assistant/page.tsx#L10-L24), [app/(dashboard)/audit/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/audit/page.tsx#L21-L24), & [app/(dashboard)/layout.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/layout.tsx#L9-L30)
  - **Issue:** These dashboard server pages rely on `requireAuth()` / `requireRole('ADMIN')` and `session.role` / `session.tenantName` instead of `getTenantContext()` / `requireTenantAdmin()` and `session.tenantRole`.
  - **How it could be exploited:** A user whose tenant is `SUSPENDED` or `DISABLED`, or whose `TenantMember.role` is `DATA_ENTRY` while `User.role` is `ADMIN`, can access `/audit` or view ADMIN-labeled UI in `/assistant` and `/alerts`.
  - **Fix:** Enforce `requireTenantAdmin()` on `/audit` and `getTenantContext()` on `/alerts` and `/assistant`, passing `tenantCtx.role` to UI components (`DashboardShell` can read `session.tenantRole || session.role` while gracefully handling platform admins on `/platform-admin`).

- **SEC-049** | **Severity:** Low | **Status:** Confirmed | **File:** [app/(dashboard)/audit/audit-client-view.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/audit/audit-client-view.tsx#L155-L185)
  - **Issue:** `handleExportCsv` quotes CSV cells but does not escape formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - **How it could be exploited:** User-entered strings (e.g., contact names or descriptions starting with `=`) logged into `AuditLog` could execute spreadsheet formulas when an admin exports and opens the CSV in Excel.
  - **Fix:** Apply the same leading-prefix formula neutralization (`'${str}`) used in `app/api/reports/export/route.ts`.

### Batch 14 — App Pages (`contacts/*`, `expenses/*`, `audit-client-view.tsx`)

- **SEC-050** | **Severity:** Low | **Status:** Confirmed | **File:** [app/(dashboard)/contacts/new/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/contacts/new/page.tsx#L1-L20)
  - **Issue:** Client-only creation page renders without a server-side `getTenantContext()` wrapper check (so users from a `SUSPENDED` / `DISABLED` tenant still render the form shell before failing on submission; `createContactAction` blocks mutations).
  - **How it could be exploited:** Suspended/unassigned sessions can inspect form layout/UI labels rather than getting blocked at page render.
  - **Fix:** Guard `(dashboard)` client-only `/new` pages with a thin Server Component wrapper calling `getTenantContext()`.

### Batch 15 & 16 & 17 (Partial) — App Pages (`money/*`, `dashboard`, `processing/*`, `purchases/*`)

- **SEC-051** | **Severity:** High | **Status:** Confirmed | **File:** [app/(dashboard)/processing/[id]/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/processing/[id]/page.tsx#L20-L36)
  - **Issue:** When `run.millType === 'EXTERNAL_MILL'`, the page queries `db.expense.findMany` (`category: 'PROCESSING'`) matching `notes` / `description` via `{ contains: run.processingNumber }` or `{ contains: run.externalMillName }` **without filtering by `tenantId`**.
  - **How it could be exploited:** Because sequential `processingNumber` values and external mill names commonly repeat across businesses, viewing an external mill processing run sums `Expense.amount` records belonging to **other tenants**, leaking cross-tenant expense totals and corrupting the displayed mill paid balance.
  - **Fix:** Add `tenantId: run.tenantId` to the `where` clause (and match by `externalMillContactId` / structured linkage rather than `contains: run.externalMillName`).

- **SEC-052** | **Severity:** Critical | **Status:** Confirmed (Call Sites Triggering SEC-041) | **File:** [app/(dashboard)/purchases/new/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/purchases/new/page.tsx#L36) & [app/(dashboard)/settings/varieties/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/settings/varieties/page.tsx#L16-L17)
  - **Issue:** `NewPurchasePage` calls `getVarieties({ activeOnly: true })` and `VarietiesSettingsPage` calls both `getVarieties()` and `getVarietyUsageStats()` **without passing `tenantId`**. As established in `SEC-041`, these helpers omit the `tenantId` filter when undefined and run `ensureDefaultVarieties(undefined)` globally across all tenants.
  - **How it could be exploited:**
    1. Opening `/purchases/new` or `/settings/varieties` in any tenant workspace scans `db.purchase` and `db.stock` across **all tenants**, populates custom varieties belonging to other businesses into the UI, and backfills them as global `tenantId: null` varieties visible to every tenant.
    2. Opening `/settings/varieties` aggregates `currentStockKg`, `totalPurchasedKg`, and `totalPurchasesCount` across **all businesses in PostgreSQL**, exposing competitor purchase/inventory volume totals per variety.
  - **Fix:** Fix `getVarieties`, `getVarietyUsageStats`, and `ensureDefaultVarieties` (`SEC-041`) to obtain `tenantId` strictly from `getTenantContext()` and remove global `tenantId: null` fallbacks.

- **SEC-053** | **Severity:** High | **Status:** Confirmed | **File:** [app/(dashboard)/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/page.tsx), [app/(dashboard)/money/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/money/page.tsx), [app/(dashboard)/money/follow-ups/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/money/follow-ups/page.tsx), [app/(dashboard)/purchases/[id]/profitability/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/purchases/[id]/profitability/page.tsx#L47), [app/(dashboard)/reports/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/reports/page.tsx#L100), [app/(dashboard)/sales/receivables/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/sales/receivables/page.tsx#L31), [app/(dashboard)/sales/[id]/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/sales/[id]/page.tsx#L28), [app/(dashboard)/stock/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/stock/page.tsx#L26-L38), [app/(dashboard)/settings/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/settings/page.tsx#L15), [app/(dashboard)/settings/users/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/settings/users/page.tsx#L8), [app/(dashboard)/settings/market-prices/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/settings/market-prices/page.tsx#L14), [app/(dashboard)/settings/varieties/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/settings/varieties/page.tsx#L12), & [app/(dashboard)/settings/notifications/page.tsx](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/settings/notifications/page.tsx#L11-L22)
  - **Issue:** These management, financial, stock-admin, and settings pages enforce access or pass admin UI/query flags using `requireAdmin()`, `requireRole('ADMIN')`, `requireAuth()`, or `session.role` from `lib/auth.ts` (which only inspect legacy `User.role` and ignore `TenantMember.role` / `Tenant.status`) instead of `requireTenantAdmin()` / `getTenantContext()`.
  - **How it could be exploited:** A user whose `TenantMember.role` is `DATA_ENTRY` (while `User.role` remains `ADMIN`) or whose tenant is `SUSPENDED` / `DISABLED` bypasses role enforcement on the management dashboard, Money hub, follow-ups tracker, purchase profitability report, all 20 management reports (`/reports`), customer receivables (`/sales/receivables`), and all `/settings/*` pages (including user/staff management), views `getStockAdjustments(30)` audit logs on `/stock`, and sees ADMIN-only return/adjustment/notification controls.
  - **Fix:** Replace `requireAdmin()`, `requireRole('ADMIN')`, and `session.role` checks on all tenant-scoped pages with `await requireTenantAdmin()` / `getTenantContext().role`.

### SEC-054 — Shared browser `sessionStorage` leaks AI chat history across users/tenants and displays financial prompts to `DATA_ENTRY` (Medium — Confirmed)
- **File & Line:** `components/ai/floating-ai-assistant.tsx` L47–53, L105–112, L195–199
- **Issue:** The floating assistant reads and persists `ChatMessage[]` (which may contain sensitive financial answers retrieved by an `ADMIN` session) under a single unpartitioned key `sessionStorage.farmsaas_ai_assistant_history`, without scoping by `userId`/`tenantId` or clearing on logout. In addition, `starterPrompts` exposes financial queries (such as receivables and profit) to `DATA_ENTRY` users in the UI.
- **Exploitation:** On a shared office browser or device, if an `ADMIN` logs out and a `DATA_ENTRY` (or another tenant's) user logs into the same browser tab before the tab closes, the new user can immediately read the previous `ADMIN` user's AI responses containing confidential receivables, payables, and profit figures.
- **Fix:** Key `sessionStorage` by `tenantId` and `userId` (or avoid persisting AI transcripts in web storage), clear AI chat history keys explicitly during logout, and filter `starterPrompts` based on role/permissions.

### SEC-055 — Navigation guard omits `/money` from `adminOnlyPaths` (Low — Confirmed)
- **File & Line:** `components/dashboard-shell.tsx` L108–119
- **Issue:** `adminOnlyPaths` lists `['/', '/reports', '/settings', '/audit']`, omitting `'/money'` even though `app/(dashboard)/money/page.tsx` and `app/(dashboard)/money/follow-ups/page.tsx` require `ADMIN`. Meanwhile `/workers` and `/expenses` remain visible in navigation for `DATA_ENTRY` (linked to `UBR-002`).
- **Exploitation:** `DATA_ENTRY` users are shown the Money navigation item and directed into an unauthorized page (`ACCESS_DENIED`), creating confusion and exposing financial route structure unnecessarily; alongside client password length checks of `< 6` characters in `components/auth/accept-invitation-form.tsx` and `components/auth/reset-password-form.tsx` that should align with stronger server password policy.
- **Fix:** Add `'/money'` (and other confirmed `ADMIN`-only sections once `UBR-002` is resolved) to `adminOnlyPaths`, and align client-side password minimum length hints with server validation.

### SEC-056 — Nullable `tenantId` and non-composite foreign keys allow cross-tenant DB links and orphaned rows (High — Confirmed)
- **File & Line:** `prisma/schema.prisma` L129–995 (e.g. `Contact` L214, `StorageLocation` L243, `Purchase` L286, `Stock` L347, `Processing` L378, `ProcessingOutput` L411, `Sale` L472, `Expense` L584/726, `BusinessAlert` L890–902, `Variety` L975)
- **Issue:** Every tenant-owned business table defines `tenantId String?` as nullable, and all foreign keys reference only single-column `id` rather than composite `(id, tenantId)`. Additionally, `BusinessAlert` defines `@@unique([userId, eventKey])` without `tenantId`, and `SystemSetting` (`prisma/schema.prisma` L790–796) has no `tenantId` column.
- **Exploitation:** Any application query or script that omits `tenantId` or fails to verify FK ownership allows rows in Tenant A (such as `Purchase`, `Sale`, `Stock`, `Task`, or `Expense`) to reference records owned by Tenant B at the SQL level, or allows null-tenant orphan rows to be created without DB constraint failure.
- **Fix:** Backfill and alter `tenantId` to non-nullable (`String`) across all business tables, introduce composite unique constraints `@@unique([id, tenantId])` and composite foreign keys where relations cross tenant-owned tables, and include `tenantId` in `BusinessAlert` uniqueness (`@@unique([tenantId, userId, eventKey])`).

### SEC-057 — Legacy `prisma/seed.ts` creates orphan null-tenant rows and an unlinked admin user (Medium — Confirmed)
- **File & Line:** `prisma/seed.ts` L10–178
- **Issue:** `prisma/seed.ts` creates `admin@groundnut.com` (`User`) without creating a `Tenant` or `TenantMember` record, creates demo `Contact`, `Purchase`, `PurchasePayment`, and `Task` rows without `tenantId` (creating `tenantId = NULL` rows), and queries `prisma.contact.findFirst({ where: { name } })` and `prisma.purchase.count()` globally without tenant scoping. It also hashes the password with bcrypt cost `10`.
- **Exploitation:** Running `npm run db:seed` against a multi-tenant database leaves an admin account with no workspace membership and injects orphaned `tenantId = NULL` contacts, purchases, and tasks into PostgreSQL; if `db:seed` is mistakenly run against a production DB without existing purchases (`purchaseCount === 0` or missing contact names), demo financial data is inserted.
- **Fix:** Update `prisma/seed.ts` to require explicit target tenant creation/membership (`Tenant` + `TenantMember`), scope all contact/purchase checks by `tenantId`, block seeding when `NODE_ENV === 'production'` unless explicitly confirmed, and use bcrypt cost `12`.

### SEC-058 — Production Content-Security-Policy permits `'unsafe-inline'` scripts and styles (Medium — Confirmed)
- **File & Line:** `next.config.ts` L26–28
- **Issue:** Production CSP allows `script-src 'self' 'unsafe-inline'` and `style-src 'self' 'unsafe-inline'`, and `img-src 'self' data: blob: https:`. (`public/offline.html` L171–178 also relies on an inline `onclick` handler and inline `<script>`.)
- **Exploitation:** While React escapes JSX by default and `react-markdown` avoids raw HTML unless configured, `'unsafe-inline'` weakens browser XSS defense-in-depth by permitting execution of any injected inline `<script>` or event-handler attribute if a DOM/HTML injection bug is ever introduced.
- **Fix:** Generate per-request cryptographic nonces in `proxy.ts` for production `script-src` instead of `'unsafe-inline'`, and move the inline reload script/handler in `public/offline.html` into an external static script.

### SEC-059 — Tenant backfill script omits `physical_bags` and `varieties` (Medium — Confirmed)
- **File & Line:** `scripts/migrate-first-tenant.ts` L113–145
- **Issue:** When backfilling `tenantId: null` records to `'tenant-primary-001'`, `migrate-first-tenant.ts` updates 22 tables but omits `physicalBags` (`physical_bags`) and `varieties` (`varieties`).
- **Exploitation:** Any `PhysicalBag` or `Variety` rows created before tenant backfill remain with `tenantId = NULL`, becoming invisible or inaccessible under tenant-scoped queries (or leaking via un-tenanted fallback reads).
- **Fix:** Add `physicalBags` and `varieties` backfills and orphaned-count verification checks to `scripts/migrate-first-tenant.ts` (before making `tenantId` non-nullable in `prisma/schema.prisma`).

### SEC-060 — Test/verification scripts mutate live `DATABASE_URL` without non-production guard and insert null-tenant rows (Low — Confirmed)
- **File & Line:** `scripts/test-user-management.ts` L18–244; `scripts/test-payment-followups.ts` L60–390; `scripts/test-procurement-intelligence.ts` L44–235; `scripts/verify-market-prices.ts` L60–355; `scripts/test-multi-tenancy-isolation.ts` L36–215
- **Issue:** None of the scripts verify that `DATABASE_URL` points to a non-production database or guard against `NODE_ENV === 'production'` before creating/updating/deleting users, contacts, purchases, sales, expenses, and tenants. `test-payment-followups.ts`, `test-procurement-intelligence.ts`, and `verify-market-prices.ts` insert records with `tenantId = NULL`, `test-ai-assistant*.ts` constructs `AIToolContext` without `tenantId`, and `test-user-management.ts` L238 asserts hardcoded `'admin123'`.
- **Exploitation:** Running any of these scripts locally while `.env` points to the live business database creates/modifies/deletes records in production (or leaves orphan `tenantId = NULL` rows if aborted mid-run).
- **Fix:** Enforce an explicit `ALLOW_DESTRUCTIVE_TEST_DB=true` + hostname/env check at the top of every DB-writing script, pass `tenantId` cleanly in test contexts/records, and remove the `'admin123'` assumption from `scripts/test-user-management.ts`.

### SEC-061 — External tab opener & unvalidated/unhandled reset-link WhatsApp UI flows (Low — Confirmed)
- **File & Line:** `components/sales/upi-qr-card.tsx` (`handleShareQrOnWhatsApp`); `components/platform-admin/tenant-manager.tsx` (Reset Link Banner & Edit Tenant Settings Modal, L801–1260)
- **Issue:** `UpiQrCard.handleShareQrOnWhatsApp` calls `window.open(waUrl, '_blank')` without `'noopener,noreferrer'`. In `TenantManager`, the generated 24-hour password-reset link (which exposes a raw reset token) can be shared directly via a `wa.me` external URL, and the Edit Tenant Settings form ignores `res.error` when `updateTenantProfileAction` fails.
- **Exploitation:** `window.open(..., '_blank')` without `noopener` leaks `window.opener` in legacy browser contexts; sharing raw reset tokens in external WhatsApp URLs increases token exposure surface; silent failures confuse platform administrators when validation fails.
- **Fix:** Pass `'noopener,noreferrer'` to `window.open`, surface `res.error` in the tenant edit modal, and deliver password reset tokens over authenticated/verified user channels rather than raw URL shares.

---

## Unclear Business Rules / Decisions Needed

- **UBR-001 (Platform Admin vs Tenant Data Access — `lib/tenant.ts`, `modules/auth/password-reset.ts`):** When a Platform Admin has no `TenantMember` record, `getTenantContext()` currently falls back to the oldest `ACTIVE` tenant as `ADMIN`, and `requireTenantAdmin()` lets `isPlatformAdmin` bypass `TenantMember.role`. Confirm whether Platform Admins should **only** manage tenant accounts/subscriptions on `/platform-admin` (strictly isolated from any tenant's business data unless explicitly added as a member or using an audited support-access workflow), or if they are intended to inspect/operate inside customer tenants.

- **UBR-002 (`DATA_ENTRY` Scope on Operational Pages vs Financial Totals/Payments — `purchases/*`, `sales/*`, `contacts/*`, `finance/*`, `stock/*`, `tasks/*`, `workers/*`):** Under `security-rules.md` and `business-rules.md` (Alerts/AI tools), `/`, `/money`, `/reports`, `/audit`, financial AI tools, and financial alerts strictly block `DATA_ENTRY` from viewing monetary balances (receivables, payables, profit, market valuations) or totals. However, `docs/application-flowchart.md`/`html` depict `DATA_ENTRY` accessing Money/Workers, and operational pages accessible to `DATA_ENTRY` (`/purchases`, `/purchases/farmers`, `/purchases/villages`, `/purchases/trips`, `/sales`, `/contacts/[id]`, `/stock`, `/stock/[id]/traceability`, `/tasks`, `/workers`) display aggregate supplier payables, total spend, customer receivables ("To Receive"), stock market valuations, payment follow-up task dues, and worker compensation totals, and allow `DATA_ENTRY` to record supplier/customer/hamali/expense/worker payments, edit worker pay, set promised payment dates, and share public contact passbook links. Confirm whether `DATA_ENTRY` should retain operational payment-entry and balance visibility on these pages, or if payment recording, aggregate due/valuation KPIs, worker compensation, and passbook sharing should be restricted to `ADMIN`.

- **UBR-003 (Processed Reference Bag Weight Mutability — `modules/procurement/actions.ts`, `app/(dashboard)/purchases/new/new-purchase-form.tsx`, `modules/sales/actions.ts`):** `docs/confirmed-business-rules.md` / `business-rules.md` state that raw groundnuts preserve each purchase lot's entered bag weight (e.g., 40kg, 42kg, 43kg, 45kg) up to processing, whereas from processing onwards (and for processed sales) everything standardizes to 50 KG per bag (`PROCESSED_REFERENCE_BAG_WEIGHT_KG`). Currently `createPurchaseAction`, `new-purchase-form.tsx`, and `createSaleAction` allow overriding `referenceBagWeightKg` on `PROCESSED` purchases and `PROCESSED` sales (and `createPurchaseAction` defaults unset weights to `'43'` even for `PROCESSED`). Confirm whether `PROCESSED` purchases and `PROCESSED` sales must strictly lock to the tenant's 50 KG processed reference bag weight.

- **UBR-004 (Single-Tenant Email Exclusivity vs Multi-Tenant Shared Users — `modules/tenants/actions.ts`, `modules/users/actions.ts`, `modules/auth/password-reset.ts`):** `User` (`email @unique`, `passwordHash`, `name`, `isActive`) is global across tenants. Confirm whether one user email should be permitted to join multiple customer business workspaces (requiring non-destructive invite acceptance without overwriting existing passwords/names and blocking cross-tenant password resets by another tenant's admin) or if each user email must belong strictly to a single tenant.

- **UBR-005 (`BOTH` & `TRADER` Contact Passbooks & Share Permissions — `modules/contacts/share.ts`):** Confirm how public statements should display ledger activity when a contact is `BOTH` or `TRADER` (currently `BOTH` omits farmer purchases when customer sales exist, and `TRADER` is treated purely as supplier/non-customer), and confirm whether `DATA_ENTRY` or only `ADMIN` may create/rotate public share tokens.

- **UBR-006 (Excess Customer Credit Handling on Returns & Overpayments — `docs/confirmed-business-rules.md`, `modules/sales/actions.ts`):** Business rules state that excess collected after a sales return forms customer credit, while `security-rules.md` forbids negative balances. Payment allocation endpoints forbid overpaying beyond current invoice `amountDue`, yet returns can push net billable amounts below `amountPaid`. Confirm how excess customer credit should be carried forward and applied cleanly to future sales.

---

## Summary Sorted by Severity

Across **364 reviewed files** (out of 380 tracked; 16 skipped — 15 image/icon assets and `package-lock.json`), the audit identified **61 findings** (**9 Critical**, **19 High**, **17 Medium**, **16 Low**) and **6 Unclear Business Rules (`UBR-001`–`UBR-006`)**.

### Critical (9)

1. **[SEC-001](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/auth.ts#L70-L181)** *(Confirmed)* — `getSession()` succeeds with `tenantId: undefined` when active membership is missing and ignores `Tenant.status`; `requireAuth()`/`requireAdmin()`/`requireRole()` rely on global `User.role` instead of `TenantMember.role`.
2. **[SEC-008](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/password-reset.ts#L31-L63)** *(Confirmed)* — `generatePasswordResetLinkAction` uses legacy `session.role`, omits active membership validation, returns plaintext reset link to the caller, and lets a tenant Admin reset passwords for `isPlatformAdmin` or multi-tenant users.
3. **[SEC-023](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/finance/actions.ts#L173-L226)** *(Confirmed)* — `recordExpensePaymentAction` has a non-locking read-check-write TOCTOU race allowing concurrent requests to overpay and corrupt `amountPaid`/`amountDue`.
4. **[SEC-029](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/processing/actions.ts#L285-L490)** *(Confirmed)* — `completeProcessingRunAction` lacks an atomic status claim inside `$transaction`, allowing concurrent completion requests to deduct raw stock twice and mint duplicate kernel/husk stock.
5. **[SEC-033](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L345-L661)** *(Confirmed)* — `recordPurchasePaymentAction` and `allocateSupplierPaymentAction` allow concurrent overpayment races, and `manualAllocationsJson` accepts negative offset entries that skew allocations without audit logs.
6. **[SEC-035](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L928-L1159)** *(Confirmed)* — `settleTripHamaliAction` checks `exp.amountDue > 0` without locking/atomic guards, permitting concurrent requests to create duplicate `ExpensePayment` and `WorkerPayment` records.
7. **[SEC-038](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/actions.ts#L406-L873)** *(Confirmed)* — `recordSalePaymentAction` and `allocateCustomerPaymentAction` allow concurrent overpayment races and negative-offset `manualAllocationsJson` manipulation.
8. **[SEC-039](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tenants/actions.ts#L384-L495)** *(Confirmed)* — `acceptTenantInvitationAction` silently overwrites `passwordHash`/`name` on existing global `User` accounts (allowing cross-tenant/`isPlatformAdmin` takeover) and lacks atomic `acceptedAt: null` claim.
9. **[SEC-052](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/purchases/new/page.tsx#L36)** *(Confirmed — triggers [SEC-041](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/varieties/queries.ts#L5-L108))* — `/purchases/new` and `/settings/varieties` invoke `getVarieties()` / `getVarietyUsageStats()` with omitted `tenantId`, scanning purchases/stocks across all tenants, writing global `tenantId: null` varieties, and exposing competitor KG/count statistics.

### High (19)

10. **[SEC-002](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/tenant.ts#L52-L112)** *(Confirmed)* — `getTenantContext()` auto-attaches a Platform Admin without membership to the oldest `ACTIVE` tenant, and `requireTenantAdmin()` lets `isPlatformAdmin` bypass `TenantMember.role`.
11. **[SEC-003](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/actions.ts#L43-L100)** *(Confirmed)* — Login rate limiter trusts spoofable leftmost `x-forwarded-for`, keys DB checks by `(email, take: 50)` (allowing per-IP password spraying and log eviction), and omits `TenantMember`/`Tenant.status` checks on login.
12. **[SEC-009](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/password-reset.ts#L69-L214)** *(Confirmed)* — Password reset tokens are stored plaintext in DB, consumed non-atomically (TOCTOU), lack password max length, and return raw `err.message`.
13. **[SEC-011](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/api/reports/export/route.ts#L45-L48)** *(Confirmed)* — `/api/reports/export` authorizes via legacy `session.role` instead of `requireTenantAdmin()` and does not check tenant status.
14. **[SEC-014](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/actions.ts#L31-L45)** *(Confirmed)* — AI assistant passes legacy `session.role` instead of `tenantCtx.role` (allowing `DATA_ENTRY` escalation to all 20 financial tools) and forwards unvalidated client `history` (including `'system'` role injection).
15. **[SEC-020](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/actions.ts#L110-L137)** *(Confirmed)* — `savePushSubscriptionAction` accepts unvalidated `endpoint` URLs (SSRF via `web-push`) and hijacks endpoint ownership via upsert.
16. **[SEC-024](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/finance/actions.ts#L263-L439)** *(Confirmed)* — `recordMillPaymentAction` lacks Zod validation, balance caps, row locking, and `contactId` tenant verification, and matches mills with `contains: millName`.
17. **[SEC-025](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/audit/queries.ts#L6-L15)** *(Confirmed)* — `getAuditLogs` checks `getTenantContext()` (no `ADMIN` check) and accepts arbitrary `filters.tenantId` cross-tenant overrides.
18. **[SEC-026](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/contacts/share.ts#L10-L266)** *(Confirmed)* — Public contact passbook omits `tenant.status === 'ACTIVE'`, leaves `null` `shareTokenCreatedAt` non-expiring, exposes internal `pay.notes`, and misclassifies `BOTH`/`TRADER` records.
19. **[SEC-030](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/actions.ts#L142-L182)** *(Confirmed)* — `recordStockMovementAction` performs a non-atomic overwrite on destination `Stock` (race condition) and merges distinct lots, overwriting per-lot `referenceBagWeightKg`.
20. **[SEC-036](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L1161-L1294)** *(Confirmed)* — `updatePurchaseBagsAction` resets all linked `Stock.quantityKg` lots back to full purchase weight even after partial transfer/milling/sale, and lacks finite/array bounds.
21. **[SEC-040](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/users/actions.ts#L168-L508)** *(Confirmed)* — Tenant-admin user management mutates global `User` records (`isPlatformAdmin`/multi-tenant risk); user queries omit `requireTenantAdmin()`; `getActiveAdminCount` misses `TenantMember.status === 'ACTIVE'`.
22. **[SEC-041](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/varieties/queries.ts#L5-L108)** *(Confirmed)* — `getVarieties`, `getVarietyUsageStats`, and `ensureDefaultVarieties` do not call `getTenantContext()` and scan/seed across all tenants whenever `tenantId` is omitted or `null`.
23. **[SEC-042](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/actions.ts#L513-L658)** *(Confirmed)* — `recordSalesReturnAction` suffers a concurrent return over-credit race, non-atomic destination stock overwrite, and collision-prone `returnNumber`.
24. **[SEC-043](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/sales/actions.ts#L76-L177)** *(Confirmed)* — `createSaleAction` does not verify `stockId` matches item `storageLocationId`/`stockState`/`variety`/`quality`, lets `PROCESSED` sales override 50 KG, and lacks `.finite()`/date checks.
25. **[SEC-044](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/reporting/queries.ts#L1-L2394)** *(Confirmed)* — All 18 reporting queries enforce `getTenantContext()` rather than `requireTenantAdmin()`, and L2170 filters `ProcessingOutput` on nonexistent `variety` column.
26. **[SEC-051](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/processing/[id]/page.tsx#L20-L36)** *(Confirmed)* — Queries `db.expense.findMany` (`PROCESSING`) by `processingNumber`/`externalMillName` with no `tenantId` filter, leaking cross-tenant expenses.
27. **[SEC-053](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/page.tsx)** *(Confirmed)* — 13 management, financial, stock-admin, and settings pages rely on legacy `requireAdmin()`, `requireRole('ADMIN')`, or `session.role` instead of `requireTenantAdmin()` / `getTenantContext().role`.
28. **[SEC-056](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/prisma/schema.prisma#L129-L995)** *(Confirmed)* — Every business model defines `tenantId String?` as nullable without composite `(id, tenantId)` foreign keys; `BusinessAlert` `@@unique([userId, eventKey])` omits `tenantId`; `SystemSetting` lacks tenant scoping.

### Medium (17)

29. **[SEC-004](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/db.ts#L8-L35)** *(Confirmed)* — Prisma `$allOperations` query extension blindly retries write/mutation operations on connection timeouts.
30. **[SEC-005](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/auth.ts#L6-L13)** *(Confirmed)* — Static hardcoded fallback `JWT_SECRET` active whenever `NODE_ENV !== 'production'`.
31. **[SEC-012](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/api/cron/alerts/route.ts#L14-L49)** *(Confirmed)* — `/api/cron/alerts` bypasses Bearer auth in non-production if `CRON_SECRET` is unset and returns raw `error.message`.
32. **[SEC-013](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/proxy.ts#L10-L43)** *(Confirmed)* — Static non-prod `JWT_SECRET` fallback; `publicRoutes` blocks `/api/cron/alerts`, `/reset-password`, and `/accept-invitation`.
33. **[SEC-015](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/actions.ts#L19-L62)** *(Confirmed)* — AI `sanitizeErrorMessage` passes through unmatched `error.message` strings and `OpenAIProvider` throws upstream HTTP error bodies.
34. **[SEC-017](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/executor.ts#L124-L137)** *(Confirmed)* — All AI tools return raw `error.message` inside `toolCalls`, bypassing `sanitizeErrorMessage`.
35. **[SEC-018](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/types.ts#L30-L36)** *(Confirmed)* — Optional `AIToolContext.tenantId` permits `undefined` Prisma filter omission and unvalidated date strings in `schemas.ts`.
36. **[SEC-021](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/actions.ts#L11-L169)** *(Confirmed)* — Alert actions/queries use `requireAuth()` without `getTenantContext()` or `tenantId` filter; preferences lack Zod validation.
37. **[SEC-031](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/actions.ts#L225-L569)** *(Confirmed)* — Stock/market-price admin checks allow `isPlatformAdmin` bypass; schemas lack `.finite()`/date checks; raw `err.message` leaked.
38. **[SEC-034](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L47-L305)** *(Confirmed)* — Procurement Zod schemas lack `.finite()`/array limits/date checks; `PROCESSED` purchases allow non-50 KG weights; raw `err.message` leaked.
39. **[SEC-045](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tenants/actions.ts#L212-L625)** *(Confirmed)* — Tenant profile/invitation actions lack Zod validation; `deleteTenantAction` hardcodes `tenant-primary-001` for audit log and omits newer tables (`PhysicalBag`, `Variety`, etc.).
40. **[SEC-046](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/tasks/actions.ts#L53-L280)** *(Confirmed)* — Tasks actions lack runtime status/date Zod validation and leak errors; `getDashboardOperations`/`getRecentActivity` return money totals without `ADMIN` guard; workforce updates miss `count > 0` and audit logs.
41. **[SEC-048](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/alerts/page.tsx#L8-L21)** *(Confirmed)* — Dashboard shell layout and `/alerts`, `/assistant`, `/audit` use `requireAuth()`/`requireRole('ADMIN')`/`session.role` instead of `getTenantContext()`/`requireTenantAdmin()`.
42. **[SEC-054](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/components/ai/floating-ai-assistant.tsx#L47-L199)** *(Confirmed)* — Shared browser `sessionStorage.farmsaas_ai_assistant_history` leaks previous `ADMIN` AI financial transcripts across logins on shared devices and exposes financial starter prompts to `DATA_ENTRY`.
43. **[SEC-057](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/prisma/seed.ts#L10-L178)** *(Confirmed)* — `prisma/seed.ts` creates `admin@groundnut.com` without `Tenant`/`TenantMember` and inserts `tenantId = NULL` demo records globally.
44. **[SEC-058](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/next.config.ts#L26-L28)** *(Confirmed)* — Production CSP allows `script-src 'self' 'unsafe-inline'` and `style-src 'self' 'unsafe-inline'` (alongside inline handlers in `public/offline.html`).
45. **[SEC-059](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/scripts/migrate-first-tenant.ts#L113-L145)** *(Confirmed)* — Tenant migration backfill omits `physical_bags` and `varieties`.

### Low (16)

46. **[SEC-006](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/rate-limit.ts#L15-L83)** *(Confirmed)* — Unbounded in-memory `rateLimitMap` lacks periodic eviction or size cap.
47. **[SEC-007](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/lib/whatsapp.ts#L103-L149)** *(Confirmed)* — Hardcoded fallback business name (`'శ్రీ లక్ష్మి గ్రౌండ్‌నట్స్'`) risks multi-tenant white-label leaks.
48. **[SEC-010](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/auth/queries.ts#L3-L7)** *(Confirmed on hash exposure & schema / Suspected on mixed-case callers)* — `getUserByEmail` returns full `User` including `passwordHash` and relies on lowercase normalization against case-sensitive `User.email @unique`.
49. **[SEC-016](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/service.ts#L387-L396)** *(Confirmed)* — In-memory AI 15 RPM limiter resets across cold starts/instances.
50. **[SEC-019](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/ai/tools/get-processing-analysis.ts#L28)** *(Confirmed — Mitigated Downstream)* — `getProcessingAnalysis`, `getRealizedProfit`, and `getSupplierHistory` AI tools do not forward `context.tenantId` explicitly (downstream domain helpers currently enforce `getTenantContext()`).
51. **[SEC-022](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/alerts/push.ts#L28-L62)** *(Confirmed)* — Fallback generates/stores `VAPID_PRIVATE_KEY` plaintext in shared `system_settings`.
52. **[SEC-027](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/contacts/actions.ts#L91-L295)** *(Confirmed)* — `updateContactAction` skips duplicate-phone check; `deleteContactAction` misses `Processing`/`Expense` check.
53. **[SEC-028](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/finance/follow-up-actions.ts#L20-L234)** *(Confirmed)* — Silent success on 0-row updates and missing `AuditLog` entries.
54. **[SEC-032](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/inventory/queries.ts#L5-L55)** *(Confirmed)* — `ensureDefaultStorageLocation` mutates DB during read/render paths and omits `referenceBagWeightKg` on backfill.
55. **[SEC-037](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/procurement/actions.ts#L807-L926)** *(Confirmed)* — `updateProcurementTripStatusAction` lacks runtime Zod enum validation; link/unlink actions omit audit logs and leak raw errors.
56. **[SEC-047](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/modules/settings/actions.ts#L19-L80)** *(Confirmed)* — Settings/variety actions lack `.finite()`/string bounds and return raw `err.message`.
57. **[SEC-049](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/audit/audit-client-view.tsx#L155-L185)** *(Confirmed)* — Audit log client-side CSV export lacks spreadsheet formula-injection neutralization.
58. **[SEC-050](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/app/(dashboard)/contacts/new/page.tsx#L1-L20)** *(Confirmed)* — Client-only creation pages (`/contacts/new`, `/workers/new`, `/tasks/new`, etc.) lack server `getTenantContext()` guards before rendering form shells.
59. **[SEC-055](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/components/dashboard-shell.tsx#L108-L119)** *(Confirmed)* — `adminOnlyPaths` omits `'/money'`; client auth/user password forms advertise/validate `minLength={6}` instead of stronger server password rules.
60. **[SEC-060](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/scripts/test-user-management.ts#L18-L244)** *(Confirmed)* — Test/verification scripts write/delete records on `DATABASE_URL` without a non-production guard, insert `tenantId = NULL` rows, and test against `'admin123'`.
61. **[SEC-061](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/components/sales/upi-qr-card.tsx)** *(Confirmed)* — `UpiQrCard` calls `window.open(waUrl, '_blank')` without `'noopener,noreferrer'`, and `TenantManager` enables external `wa.me` sharing of 24-hour reset links while ignoring `updateTenantProfileAction` errors.

---

## Remediation Status (Updated 2026-12-22)

### Business Decisions Resolved (`UBR-001`–`UBR-006`)
Confirmed rules are documented in [docs/confirmed-business-rules.md](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/docs/confirmed-business-rules.md), [.agents/rules/business-rules.md](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/.agents/rules/business-rules.md), and [.agents/rules/security-rules.md](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/.agents/rules/security-rules.md):
- **UBR-001:** `isPlatformAdmin` is strictly isolated to `/platform-admin` unless explicitly added as an active `TenantMember`; no auto-fallback to customer tenants, no `requireTenantAdmin()` bypass, and no cross-tenant user password resets by Platform Admins.
- **UBR-002:** `DATA_ENTRY` retains operational entry and payment recording on `/purchases`, `/sales`, `/contacts`, `/stock`, `/tasks`, and `/workers`, while `/`, `/money`, `/reports`, `/audit`, `/settings`, financial AI tools, financial alerts, and public passbook token creation/rotation are `ADMIN`-only.
- **UBR-003:** `PROCESSED` purchases and sales default to the tenant's processed reference bag weight (`50 KG`), with per-purchase / per-line-item override allowed.
- **UBR-004:** One global `User` email may join multiple tenants via `TenantMember`; invitation acceptance never overwrites an existing user's `passwordHash`, `name`, or `isActive`, and Tenant Admins cannot reset passwords for `isPlatformAdmin` or multi-tenant users.
- **UBR-005:** `/p/statement/[token]` supports combined supplier + customer passbook ledgers for `BOTH` and `TRADER`, requires `Tenant.status === 'ACTIVE'` and a non-null unexpired `shareTokenCreatedAt`, excludes internal payment `notes`, and restricts token creation/rotation to `ADMIN`.
- **UBR-006:** Invoice `amountDue` remains floored at `₹0` after returns, with any excess collected displayed explicitly as Customer Credit / Advance.

### Finding Status Summary (`SEC-001`–`SEC-061`)
- **Fixed in Application Code (56 findings):**
  - **Auth, Sessions & Multi-Tenant Isolation (19 — `SEC-001`–`SEC-005`, `SEC-008`, `SEC-009`, `SEC-011`–`SEC-013`, `SEC-039`, `SEC-040`, `SEC-045`, `SEC-048`, `SEC-050`–`SEC-053`, `SEC-055`):** Strict `JWT_SECRET` enforcement (no static non-prod fallback), `session.tenantId`/`tenantRole` bound to active `TenantMember` + `ACTIVE` `Tenant`, pure Platform Admin isolation (`UBR-001`), trusted IP extraction + per-IP & per-IP-email login rate limits, SHA-256 hashed single-use atomic reset tokens, bcrypt cost `12`, 8–100 char alphanumeric passwords, non-destructive multi-tenant invite acceptance (`UBR-004`), scoped `users` / `tenants` / `audit` queries (`requireTenantAdmin()`), guarded processing expenses (`SEC-051`), server-enforced page & API RBAC (`/`, `/money`, `/reports`, `/audit`, `/settings`, `/alerts`, `/assistant`, `/api/reports/export`), and fail-closed `CRON_SECRET` on `/api/cron/alerts`.
  - **Financial, Stock & Processing Concurrency + Validation (20 — `SEC-023`, `SEC-024`, `SEC-027`–`SEC-038`, `SEC-042`–`SEC-044`, `SEC-046`, `SEC-047`, `SEC-049`):** Row-level `FOR UPDATE` locking + atomic status claims + conditional stock increments/decrements on expense payments, mill payments, processing completion, purchase/supplier payments, hamali settlements, bag edits, stock movements/adjustments, sale payments, customer allocations, and sales returns; finite/bounds/date validation across all Zod schemas; `referenceBagWeightKg` defaults by `stockState` (`UBR-003`) & preserved during stock sync (`SEC-032`); `ProcessingOutput` filter fixed on `sourceStock.variety` (`SEC-044`); contact phone uniqueness on update + processing/return delete guards + `deleteMany` tenant filter (`SEC-027`); `updateMany` 0-row errors & audit logging (`SEC-028`, `SEC-046`); CSV formula neutralization (`SEC-049`).
  - **Varieties, Alerts, Public Passbooks, AI & Tooling (17 — `SEC-006`, `SEC-007`, `SEC-014`, `SEC-015`, `SEC-017`, `SEC-018`, `SEC-020`–`SEC-022`, `SEC-025`, `SEC-026`, `SEC-041`, `SEC-054`, `SEC-057`, `SEC-059`–`SEC-061`):** Mandatory tenant scoping on varieties (`SEC-041`/`SEC-052`), alerts (`SEC-021`), push endpoint SSRF/ownership checks (`SEC-020`), production env-only VAPID keys (`SEC-022`), `ADMIN`-only passbook tokens + strict expiry + redacted notes + `BOTH`/`TRADER` ledger (`SEC-026`), `AI` role from `tenantCtx.role` + validated chat history + required `AIToolContext.tenantId` + sanitized provider & tool errors (`SEC-014`, `SEC-015`, `SEC-017`, `SEC-018`), per-user `sessionStorage` isolation & role-filtered starter prompts (`SEC-054`), safe `noopener,noreferrer` window opens & surfaced TenantManager errors (`SEC-061`), and hardened `prisma/seed.ts`, `migrate-first-tenant.ts`, and `scripts/*` DB safety guards (`SEC-057`, `SEC-059`, `SEC-060`).
- **Mitigated / Partially Open Due to Platform Constraints or Explicit Schema Window (5 findings):**
  - **`SEC-056` *(Schema DDL Deferred Pending Explicit Maintenance Window)*:** Application-layer code now requires non-null active `tenantId` (`getTenantContext()` / `requireTenantAdmin()`) and verifies cross-tenant foreign keys (`assertTenantOwnership()`), while PostgreSQL DDL changes in `prisma/schema.prisma` (making `tenantId` non-nullable, adding composite `(id, tenantId)` foreign keys, tenant-scoping `SystemSetting`, and adding `tenantId` to `BusinessAlert @@unique`) were intentionally **not** pushed to avoid unapproved destructive migrations against live business data. Apply after running updated `scripts/migrate-first-tenant.ts` and confirming zero `NULL` rows.
  - **`SEC-010` *(Mitigated in App Layer)*:** `getUserAuthByEmail` is separated from safe `getUserByEmail` (no `passwordHash` projection), and all auth/invite flows lowercase email inputs; PostgreSQL column-level case-insensitive collation (`citext` / expression index) requires a schema migration.
  - **`SEC-016` *(Mitigated Per-Instance)*:** AI Assistant 15 RPM rate-limit keys include `${tenantId}_${userId}` with bounded map eviction (`SEC-006`); persisting AI rate limits across distributed cold starts would require a DB/Redis counter similar to login rate limiting.
  - **`SEC-019` *(Enforced via Downstream `tenantId` Context)*:** `getRealizedProfit` and `getSupplierHistory` now forward `context.tenantId` explicitly; `getProcessingAnalysis` delegates to `getProcessingRunById`/`getProcessingReport` which enforce `getTenantContext()` on the server.
  - **`SEC-058` *(Script CSP Hardened; Styles Intentionally Permitted)*:** `proxy.ts` and `next.config.ts` eliminate `'unsafe-inline'` from `script-src` using per-request cryptographic nonces (`'strict-dynamic'`) and externalized `public/offline.js` for `public/offline.html`. `style-src 'self' 'unsafe-inline'` remains enabled to support React inline `style` attributes.

