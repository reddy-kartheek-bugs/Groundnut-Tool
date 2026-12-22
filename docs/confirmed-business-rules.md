# Groundnut Business SaaS — Confirmed Business Rules

Version: 1.0
Status: Authoritative source of truth

## Authority
This document contains business decisions confirmed by the business owner. It takes precedence over older assumptions, open questions, generic ERP conventions, and implementation convenience.

If it conflicts with older PRD, MVP design, architecture, code, or agent rules:
1. Do not silently choose.
2. Preserve the confirmed rule.
3. Report the conflict.
4. Do not invent a replacement.

## Business
This is a groundnut procurement, processing, inventory, B2B trading and credit-management product. It supports raw purchases, already-processed purchases, raw sales, processed sales, processing, stock, credit/installments, receivables, payables, workers, expenses, tasks and reports.

Do not force the business into a generic ERP or retail POS workflow.

## Users
### ADMIN
The user and the business owner/father are full-access admins. Admins can access operational areas, dashboard, reports, settings/management and admin corrections.

### DATA_ENTRY
A trusted operator user can create/edit operational records and record operational payments on operational routes (`/purchases`, `/sales`, `/contacts`, `/stock`, `/tasks`, `/workers`), including viewing operational stock, customer/supplier balances, and purchase/sales history needed for operational work. They cannot access management dashboards (`/`), Money management (`/money`), `/reports`, `/audit`, `/settings`, ADMIN adjustments/manual payment allocation overrides, financial AI tools, financial alerts, or public passbook share-link creation/rotation. Authorization is server-side per active workspace membership (`TenantMember.role`).

### Platform Admin & Multi-Tenant Users
- **Platform Admin Isolation:** Platform Admins (`isPlatformAdmin`) manage tenant workspaces and lifecycle strictly on `/platform-admin`. They must NOT automatically access or mutate a customer tenant's business data unless explicitly invited/added as a `TenantMember` of that workspace, and customer tenant Admins must never view or reset credentials of a Platform Admin.
- **Multi-Tenant Email Membership:** One email address (`User`) may belong to multiple business workspaces via `TenantMember`. Accepting an invitation attaches/activates workspace membership without overwriting an existing active user's password or display name, and a Tenant Admin in one workspace may never reset the password or modify global credentials of a user who belongs to other active workspaces or is a Platform Admin.

## Contacts
Use one unified Contacts model for FARMER, BROKER, TRADER, CUSTOMER and BOTH. External mills are also Contacts. Do not create separate entity tables when the unified model is sufficient.

### Public Passbook Share Links
- Expiring tokenized public passbook links (`/p/statement/[token]`) support combined purchases + sales ledgers when a contact is `BOTH` or `TRADER`.
- Internal payment notes (`notes`) are omitted from public unauthenticated passbook views.
- Generating or rotating a contact's public share link is restricted to `ADMIN` and requires the tenant workspace to be `ACTIVE`.

## Procurement & Sourcing Intelligence
Sources: DIRECT_FARMER, BROKER, OTHER_TRADER. Broker is captured separately. One procurement trip can contain multiple separate purchase records. Sourcing village is captured per purchase with fallback to supplier location; purchases lacking village data are explicitly tracked under "Unknown / Not recorded".

### Farmer Procurement Profile
Unified Contact system provides a dedicated Farmer Procurement Intelligence Profile for farmers and suppliers, showing:
- Total purchases count, total quantity (KG and equivalent bags), total spend, amount paid and amount due
- Average purchase rate per reference bag
- Average 100g pod sample kernel percentage (where sample data exists)
- Quality distribution breakdown
- Sourcing village history and last purchase date
- Complete chronological purchase patti history

### Village Procurement Intelligence
Aggregates sourcing history by village origin:
- Total purchases, volume in KG and derived bags, total spend, average purchase rate
- Count and list of active sourcing farmers in the village
- Village-level quality grade breakdown
- Average 100g pod sample kernel percentage (or "No sample recorded")

### Procurement Trips & Sourcing Costs
Field procurement runs coordinate sourcing across multiple farmers in a village/mandi:
- Tracks vehicle, driver, trip date, and status (PLANNED, IN_PROGRESS, COMPLETED, CANCELLED)
- Aggregates multiple individual farmer purchases into a unified trip view
- Segregates Groundnut Purchase Value (direct farmer payable) from Trip Operating Expenses (transport, fuel, driver, loading labour)
- Vehicle hire terms: tracks whether vehicle rental already includes fuel (`fuelIncluded`) and driver (`driverIncluded`) to avoid double-charging
- Loading labour (Hamali) & 1-Click Settlement:
  - Links specific workers, tracks bags handled and bag rates, with strict separation between wages incurred vs. wages paid
  - 1-Click Settlement mechanism available directly on Procurement Trip page (`/purchases/trips/[id]`) and Money / To Pay dashboard (`/money`)
  - Supports both individual worker settlement and 1-click bulk settlement for the entire loading crew
  - Payment modes: Cash (field/mandi default), UPI, Bank Transfer
  - Database consistency: Automatically creates additive `ExpensePayment` records, updates `Expense` (`amountPaid`, `amountDue`, `paymentStatus = 'PAID'`), and if linked to a registered `Worker`, creates a corresponding `WorkerPayment` (`paymentType: 'WAGE'`) in the same database transaction (`db.$transaction`), ensuring the worker's ledger at `/workers/[id]` is immediately synchronized without duplicate entries
- Multi-purchase allocation rule: When a trip contains multiple purchases, artificial allocation formulas (FIFO, equal split, proportional KG/value) are strictly prohibited. Trip costs are tracked and analyzed at the trip level, and individual purchase profitability explicitly flags "Purchase-level allocation unavailable". Only sole-purchase trips attribute 100% of trip costs directly.
- Analytical unit metrics: Actual KG is the source of truth; derived 43 KG raw reference bags; Cost/KG (`totalTripCost / totalPurchasedKg`); Cost/Ref Bag (`totalTripCost / (totalPurchasedKg / 43)`); All-in landed outlay (`totalPurchaseValue + totalTripCost`)
- Incurred vs. Paid: Unsettled trip operating liabilities are tracked in Money / To Pay operating payables ledger.

### Physical Bag-Wise Weight Tracking & Standard Bag Equivalent
- **Three-Tier Measurement Distinction**: The system enforces strict separation between:
  1. **Actual Physical Bag Count**: Integer count of gunny/jute bags physically weighed on the scale.
  2. **Actual Measured KG**: Sum of all individual physical bag weights recorded at scale (`Decimal(10, 3)`), which is the universal source of truth for stock quantities, financial settlement, and accounting.
  3. **Standard Reference Bag Equivalent**: Derived commercial reporting metric (`Actual Total KG / ReferenceBagWeightKg` — 43 KG for raw groundnuts, 50 KG for processed kernels, or configured lot weight). Standard bag equivalents are never counted as physical bags and never replace actual KG.
- **Dynamic Unlimited Bag Entry**: Supports unlimited dynamic bag-by-bag entry per purchase (1, 5, 20, 50, 100+ bags) with rapid keyboard flow (`Enter` key adds next row and focuses input), bulk bag shortcuts (`+5 Bags`, `+10 Bags`), and real-time live telemetry.
- **Weighment Mode Flexibility**: Both "Bag-Wise Weighment" and "Direct Total KG" entry are supported, allowing users to choose bag-by-bag recording or aggregate entry without breaking historical purchases.
- **Zero Duplicate Stock Invariant**: Individual physical bags are pure measurement entries stored in `PhysicalBag`; `Stock` is created strictly once per purchase using the authoritative actual KG.
- **Multi-Supplier Trip Aggregations**: Procurement trips aggregate supplier-wise physical bag breakdowns alongside trip-level physical bag counts, total actual KG, average bag weight, and standard bag equivalents across all participating farmers.

## Raw sampling (100g Pod Sample Testing)
Physical 100g raw pod cracking sample is captured at purchase weighment to measure kernel yield:
- Stores measured pod sample weight in grams (typically 100g) and kernel weight extracted in grams
- Derived kernel percentage: `(kernelWeightGrams / sampleWeightGrams) * 100`
- Optional per purchase. If no sample was recorded, the system explicitly displays "No sample recorded" without guessing or inventing numbers.
- Used for factual historical quality analysis by farmer, village, and procurement trip. No subjective rankings or AI recommendations are applied.

## Already-processed purchases
Already-processed groundnuts enter PROCESSED stock directly, default to the tenant's processed reference unit (`50 KG`), allow overriding the reference bag weight per purchase when packed differently, may record quality, size and moisture, and do not require a raw processing run.

## Quality, size and varieties
Quality and size are independent. Quality names are flexible. Large/big and wrinkled/small are common examples, not fixed exhaustive values. Prices may vary by quality and size.

### Groundnut Varieties Catalog & KG-First Stock Management
Groundnut varieties (e.g. K6 / Kadiri-6, Kadiri-9, TAG-24, G-4, G-5, Dharani, JL-24, TMV-2, Western/Bold, Java) are managed via an authoritative, customizable catalog (`/settings/varieties`):
- Varieties are decoupled from fixed bag weights because the same variety may be purchased in different packing weights (e.g. 40kg, 42kg, 45kg) depending on the individual deal, mandi, or farmer.
- Actual Weight in KG is the universal primary source of truth across purchases, stock, and dashboard.
- Stock and purchase summaries support segregated breakdown by variety and actual lot packing weights, eliminating misleading forced single-weight (43kg) conversions.
- Fast purchase entry provides a searchable variety dropdown with one-tap inline quick-creation of new varieties.

Husk is separate from processed kernel stock.

## Stock
Track stock by storage location, variety, quality/size where applicable, and RAW/PROCESSED status. Formal batch numbers are not part of the workflow. Stock movements between rooms must preserve movement history. Admin stock adjustments require a reason and remain auditable.
- **Reference Bag Weight Preservation**: Actual KG is always the source of truth. Equivalent bags are derived (`actual KG / referenceBagWeightKg`).
  - **Up to Processing (Raw Stage)**: Each purchase lot preserves its own purchase reference bag weight (e.g., 40kg, 42kg, 43kg, 45kg) as entered when bought. This reference bag weight is preserved throughout storage room transfers, stock adjustments, and partial processing deductions so remaining bags never revert to a fixed 43kg.
  - **From Processing Onwards (Processed Kernels Stage)**: Once processed/milled into kernels, stock is standardized into 50 KG per bag (`PROCESSED_REFERENCE_BAG_WEIGHT_KG`).

## Processing
Processing starts from RAW stock. V1 records actual input and actual outputs, including kernel grades, husk and other waste/loss where applicable. Multiple outputs are supported. Do not impose a fixed yield formula.
- Input equivalent bags are calculated from the raw source stock lot's own reference bag weight (`inputKg / sourceLot.referenceBagWeightKg`).
- Output kernel stock rows are standardized to 50 KG per bag.

Mill types:
- OWN_MILL: We own the mill. After processing, we receive the kernels and the husk. Husk must be recordable as a separate by-product, becomes our stock (`StockState.HUSK`), can later be sold, and is tracked separately from kernel stock.
- MONTHLY_RENTED_MILL: The mill is rented monthly. After processing, the mill owner keeps the husk. We DO NOT receive or own the husk. The system strictly rejects husk outputs and never creates husk stock for our business. We only receive kernel outputs.
- EXTERNAL_MILL: We send groundnuts to an external mill. The external mill operator retains the husk. The system strictly rejects husk outputs and never creates husk stock for our business. External mills may charge per equivalent bag and are Contacts with payable tracking.

Monthly mill rent is a fixed separate operating expense and is not prorated per bag.

## Broker commission
Broker commission is separate from the purchase rate and linked to the purchase. It may be recorded by bag or amount according to the actual deal.

## Sales
Both RAW and PROCESSED stock can be sold.
- Raw sales default to the source stock lot's reference bag weight (e.g. 40kg, 42kg, 43kg, 45kg) and allow editing per line item.
- Processed sales default to the tenant's processed reference weight (`50 KG`) and allow overriding the reference bag weight per line item when packed differently.
- Admin enters the applicable current rate; it remains stored until updated.
One sale can contain multiple quality/size combinations and must deduct the correct stock. Deducting stock preserves the source lot's reference bag weight when recalculating remaining equivalent bags.

## Payments
Purchases and sales may be unpaid, partially paid or fully paid. Payment records are additive and never overwrite history.
Payment date is mandatory.
Methods: CASH, UPI, BANK_TRANSFER.
Transaction reference is optional.

Supplier payment default allocation: oldest outstanding purchase first. Admin can override.
Customer payment default allocation: oldest outstanding sale first. Admin can override.

Balances must be available overall and per transaction.

## Payables
Payables may include farmers, traders, brokers where commission is due, external mills, workers, monthly mill-rent providers, and operational expense vendors. Outstanding operating expenses must be prominently tracked in the Money / To Pay dashboard and reports.

## Workers
Workers are DAILY or MONTHLY. Daily work can be variable, including procurement, processing and handpicking. Handpicking may be paid per bag. Monthly salary can change. Do not invent attendance/payroll automation.

## Expenses
Expenses include legitimate business costs such as transport, mill rent, processing, labour, fuel, food and other operating expenses. Link expenses to relevant purchase/trip/processing/sale where useful and known.
- Incurring an expense does NOT equal paying it. Expenses track amount incurred, amount paid, amount due, and payment status (UNPAID, PARTIAL, PAID).
- Payments against expenses are additive historical records in an ExpensePayment ledger (date, amount, method, reference/notes).
- Money / To Pay section tracks operating expense payables alongside trade payables, allowing partial or full payment recordings.
- Accrual P&L tracks total operating expenses incurred, while Cashflow / Realized Profit tracks actual cash paid for operating expenses.

## Returns
Returned stock does not automatically return to its original stock row. An Admin chooses the destination, including quality/size/storage as applicable. Preserve the return history. When sales returns occur, the returned stock value (equivalent bags × rate per bag) is itemized and deducted from the Digital Patti, net billable sale amount, and customer balance due across all linked modules (receivables, reports, dashboard). Keep the invoice `amountDue` floored at `₹0` (never negative) and display any excess collected explicitly as Customer Advance / Refund Credit on the bill and ledger for future settlement or adjustment.

## Market price and valuation
Admin enters current market price/ranges and the stored value remains until updated. Unsold inventory is valued using current market price. Estimated inventory value must not be presented as realized cash profit.

## Profit and traceability
Required traceability:
Purchase → processing → output → sale.

For processed purchase flows, finalized purchase-level profit is shown only after relevant processing is completed and required actual cost/output information exists. Do not invent standard yield or cost formulas.

A raw purchase sold raw is an explicitly unresolved edge case if its profit treatment is not covered by the confirmed workflow; do not invent the rule.

## Dashboard and reports
Dashboard emphasizes money to receive, money to pay, raw stock, processed stock, today's work, processing and payment follow-ups. A separate cash-position feature is not a confirmed requirement.

Reports are organized into 6 business domain categories covering 20 authoritative reports:
1. **Profit & Margins**: Net Operational Margin (Accrual P&L), Purchase-to-Sale Traceable Profit (Realized Margin), and Unsold Stock Market Valuation (point-in-time pricing, strictly not recognized as realized profit).
2. **Procurement & Sourcing**: Purchases Register, Sourcing Villages Intelligence, Supplier/Farmer Procurement Register, and Procurement Trip Cost Analysis.
3. **Sales & Receivables**: Sales Register, Sales Collections History, and Customer Receivables / Aging.
4. **Stock & Traceability**: Raw Stock Register, Processed Stock Register, Stock Movement Register, and End-to-End Audit Traceability.
5. **Processing & Milling**: Processing Runs Register and Output & By-products (Kernel / Husk) Register.
6. **Expenses & Cashflow**: Operating Expenses Register, Combined Payables Register, and Supplier Purchase Payments.

All reports enforce:
- Authoritative server-side calculations (reusing domain modules; no duplicate or fabricated accounting).
- Date range filtering (Today, This Week, This Month, All Time, Custom) and contextual filters (supplier, customer, village, mill, storage, etc.).
- Role-based server-side security (ADMIN-only for both UI access and CSV downloads).
- Full 4-language localization across English, Telugu (AP & Telangana), Kannada (Karnataka APMC mandis e.g. Raichur, Ballari, Yadgir), and Gujarati (Gujarat Saurashtra cluster e.g. Rajkot, Gondal).
- RFC 4180 CSV export with UTF-8 BOM encoding for seamless Excel compatibility.
- Do not invent farmer/customer/supplier performance scores or rankings. Preserve raw data for future analysis.

## Push Notifications & Business Alerts
The system implements a dual-layer notification architecture:
1. **In-App Business Alerts**: Full alert center (`/alerts`), header bell icon with unread badge, and dashboard priorities integration. Operates 100% reliably even if push notifications are denied or unsupported.
2. **PWA Web Push Notifications**: Standards-based Web Push utilizing the service worker (`public/sw.js`). Supports multi-device registration per user and automatically purges stale/unregistered endpoints (HTTP 404/410).

Confirmed rules:
- **Authoritative Data Reuse**: Never duplicate calculations. Reuses existing follow-up queries (`modules/finance/follow-up-queries.ts`), task queries (`modules/tasks/queries.ts`), inventory states, and processing statuses.
- **Payment & Due Date Alerts**:
  - Customer payment due today or overdue.
  - Supplier payment due today or overdue.
  - Expense due today or overdue (strictly quotes outstanding amount = incurred - paid; never claims total expense is unpaid).
- **Task Alerts**: Reminders for pending tasks due today or overdue.
- **Stock Alerts**: Only triggered if an explicit threshold is configured in `SystemSetting` (`LOW_STOCK_THRESHOLD_BAGS`). If unconfigured, no arbitrary threshold is fabricated.
- **Processing Alerts**: Planned or pending processing runs.
- **Deterministic Deduplication**: Unique compound key `[userId, eventKey]` ensures zero spam. Repeated dashboard visits or background checks never generate duplicate alerts.
- **Role Isolation**: Server-side enforced. ADMIN receives financial amounts and operational alerts. DATA_ENTRY operators receive only operational alerts, strictly excluding sensitive monetary totals.
- **Read State**: Tracked per user (`isRead`, `readAt`). One user reading an alert does not affect another user's alert status.
- **Localization**: Full 4-language localization (English, Telugu, Kannada, Gujarati) across all alerts, filters, and notification settings.

## AI Business Assistant (Phase 1 & Phase 2: Read-Only Business Intelligence Tools)
The system incorporates an authoritative server-side AI Business Assistant (`/assistant`) providing conversational natural-language answers grounded strictly in verified business records:

1. **Architecture & Database Safety**:
   - The AI operates through controlled server-side read-only tool calls: User → AI Chat UI/API → LLM → Approved Tool Calls → Server-side Authorization → Existing Domain Services → Prisma → PostgreSQL.
   - The AI is never permitted to construct or execute arbitrary SQL, access PostgreSQL directly, or mutate any data.
   - AI write operations (creating purchases, sales, payments, tasks, stock adjustments, user management) are strictly forbidden in this phase.
   - **Provider Abstraction & Gemini Connection**: Decoupled server-side provider interface (`LLMProvider`) with adapters for `MockProvider`, `GeminiProvider` (connected via the official `@google/genai` SDK), and `OpenAIProvider`. The system never hardcodes business logic to a single AI vendor.
   - **Gemini Free-Tier Model & Configuration**: Defaults to `gemini-2.5-flash`, configurable via `GEMINI_MODEL` or `AI_MODEL`. Free-tier rate limiting enforced via sliding window (15 RPM per user) to protect quota.
   - **Date Resolution**: Natural language timeframes (today, yesterday, this week, this month, last month, this year, or between two dates) are resolved server-side into exact calendar day timestamps using the business timezone.
   - **Development Mock Mode**: In development and testing without an API key, the system runs safely in transparent Mock Mode. The mock provider clearly identifies itself as `[DEVELOPMENT MOCK MODE]` and never pretends to be a real AI model, while fully testing orchestration, tool calling, authorization, and domain logic.
   - **Credential Security & Error Sanitization**: All AI keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `AI_API_KEY`) are strictly server-side and never exposed to the client browser via `NEXT_PUBLIC_*`. Provider errors (invalid key, rate limits, model unavailable, timeouts) are sanitized and mapped to user-friendly messages without leaking keys, paths, or stack traces.

2. **Approved Business Tools (20 Read-Only Tools)**:
   *Phase 1 Tools (10 tools):*
   - `getCurrentStock`: Current inventory summary in actual KG (source of truth), equivalent bags, location, variety, quality, and grade breakdowns. (Role: DATA_ENTRY & ADMIN)
   - `getCustomerReceivables`: Trade receivables, customer debtor list, credit balances, respecting oldest-first allocation and admin overrides. (Role: ADMIN only)
   - `getSupplierPayables`: Liabilities owed to suppliers, external processing mills, and operating expenses. (Role: ADMIN only)
   - `getOverduePayments`: Overdue receivables, payables, and operating expenses categorized using recorded promised payment dates. (Role: ADMIN only)
   - `getPurchaseSummary`: Procurement volume in KG, bags, counts, supplier breakdown, and village origin statistics. Financial spend amounts restricted to ADMIN. (Role: DATA_ENTRY & ADMIN)
   - `getSalesSummary`: Net sales volume in KG, bags, customer rankings, and quality grades using authoritative sale rates. Net revenue restricted to ADMIN. (Role: DATA_ENTRY & ADMIN)
   - `getProcessingSummary`: Groundnut milling runs, actual input KG, output kernel and husk KG, respecting mill type husk ownership. (Role: DATA_ENTRY & ADMIN)
   - `getRealizedProfit`: Authoritative purchase-to-sale realized profit from closed/partially-sold lots. Strictly separated from cash position and unsold stock valuation. (Role: ADMIN only)
   - `getTasksDue`: Follow-up reminders and action items due today or overdue. (Role: DATA_ENTRY & ADMIN)
   - `getUnsoldStockValue`: Unsold inventory valuation based on current Admin-entered market price ranges. Strictly flagged as estimated valuation, not revenue or realized profit. If unpriced, reports price unavailable without fabricating numbers. (Role: ADMIN only)

   *Phase 2 Expanded Intelligence Tools (10 tools):*
   - `getPurchaseProfitDetail`: Deep traceability into individual purchase profitability, investment, linked sales, unsold stock valuation, and completeness status. (Role: ADMIN only)
   - `getStockTraceability`: Complete lifecycle traceability (Purchase → Raw Stock → Processing Run → Output Kernels & Husk → Godowns → Sales). Supports raw sales and already-processed purchases. (Role: DATA_ENTRY & ADMIN)
   - `getProcurementSummary`: Procurement trips intelligence, vehicle rental inclusions (fuel/driver), hamali worker wages, unit cost/kg and cost/43kg bag, strictly preventing artificial cost allocations on multi-purchase trips. (Role: ADMIN only)
   - `getExpenseSummary`: Operating expense liabilities, distinguishing incurred vs. paid amounts across categories (transport, mill rent, labor, fuel, food, repairs). (Role: ADMIN only)
   - `getMarketPriceSummary`: Admin-configured benchmark price ranges for raw 43kg bags and processed 50kg bags; powers unsold stock valuations. (Role: ADMIN only)
   - `getCustomerHistory`: Customer commercial ledger, sales volume, returns deduction, payment history, and current receivables. (Role: ADMIN only)
   - `getSupplierHistory`: Supplier sourcing profile, purchase volume, 100g sample cracking yield %, payments, payables, and village history. (Role: ADMIN only)
   - `getProcessingAnalysis`: Detailed milling analytics, actual outputs, kernel recovery %, and strictly enforcing the Husk Ownership Rule (`OWN_MILL` husk is business stock; `MONTHLY_RENTED_MILL` and `EXTERNAL_MILL` husk is excluded). (Role: DATA_ENTRY & ADMIN)
   - `getPaymentHistory`: Cashflow payment history across customers, suppliers, expenses, and workers; highlights cash liquidity distinct from profit. (Role: ADMIN only)
   - `getBusinessComparison`: Comparative multi-metric period analysis (this month vs last month, etc.) across purchases, sales revenue, realized profit, processing volume, and operating expenses. (Role: ADMIN only)

3. **Role-Based Authorization & Auditing**:
   - Enforced server-side using authenticated session tokens.
   - ADMIN: Full access to all 20 tools.
   - DATA_ENTRY: Operational read tools only (7 tools: `getCurrentStock`, `getPurchaseSummary`, `getSalesSummary`, `getProcessingSummary`, `getTasksDue`, `getStockTraceability`, `getProcessingAnalysis`). Financial receivables, payables, profit, and market valuations are strictly rejected server-side.
   - Every tool execution is logged in the `AuditLog` table with `action: AI_QUERY` without recording sensitive chat secrets.

4. **Multi-Tool Reasoning & Source Navigation**:
   - Multi-step reasoning: Assistant can chain up to 4 tool calls in a single session turn to answer multi-dimensional business questions.
   - Deep Links: Returns interactive navigation links (`sources`) for instant UI drill-down to relevant SaaS pages.

5. **Bilingual Localization**:
   - Full multilingual support across English, Telugu, Kannada, and Gujarati for starter chips, interface labels, and prompt synthesis.

## Auditability
Important mutations preserve actor, timestamp and affected change information where appropriate. Stock adjustments require a reason. Never silently destroy financial or stock history.

## Agent rule
Never invent, simplify, reinterpret or replace a confirmed workflow. If something genuinely blocks implementation and is not covered here, stop and ask the business owner.

