---
trigger: always_on
---

# Business Rules

## Authority

The authoritative business rules are defined in:

docs/confirmed-business-rules.md

Before modifying business logic, database models, workflows, financial calculations, inventory logic, payment allocation, processing, sales, purchases or permissions, read that file first.

If another document or implementation conflicts with confirmed business rules, do not silently choose one.

Report the conflict.

## Core Workflow

Supplier
→ Purchase
→ Procurement   
→ Raw Stock
→ Processing
→ Grading
→ Processed Stock
→ Sale
→ Customer Credit
→ Payment

Additional supported flows:

Already-Processed Purchase
→ Processed Stock
→ Sale

Raw Stock
→ Raw Sale

## Units & Varieties

Actual KG is always the source of truth. Equivalent bags must be calculated from actual KG (`actual KG / referenceBagWeightKg`).

- Varieties Catalog & KG-First: Groundnut varieties (K6, Kadiri-9, TAG-24, G-4, G-5, Dharani, JL-24, TMV-2, Bold, Java) are managed in `/settings/varieties`. Varieties are decoupled from fixed bag weights because the same variety can be packed at 40kg, 42kg, 45kg, etc. Actual KG is the primary metric everywhere, with segregated variety and bag weight breakdowns avoiding misleading single-weight (43kg) conversions.
- Raw stage (Up to Processing): Each purchase lot preserves its own purchase reference bag weight (e.g. 40kg, 42kg, 43kg, 45kg) as entered when bought. This weight is preserved throughout storage room transfers, stock adjustments, and partial processing deductions (so remaining bags do NOT revert to 43kg).
- Processed stage (From Processing Onwards): Processed kernel outputs standardize into 50 KG per bag (`PROCESSED_REFERENCE_BAG_WEIGHT_KG`); already-processed purchases and processed sales default to 50 KG and allow overriding the reference bag weight per purchase / line item.
- Sales: Raw groundnut sales default to the source stock lot's reference bag weight or allow editing per line item; processed sales default to 50 KG and allow editing per line item.

Never require manual equivalent-bag entry when it can be derived. Reference weights are configurable by ADMIN.

## Purchases

Purchases may come from:

- Direct farmer
- Broker
- Other trader

A procurement trip may contain multiple separate purchase records.

Each supplier transaction remains separate.

### Procurement Intelligence & 100g Sample Testing

- Farmer Profile: Aggregates historical volume, average purchase rates, 100g sample cracking yield, quality breakdown, and village history per farmer contact.
- Village Intelligence: Aggregates volume, rates, quality distribution, and 100g sample yield across sourcing origins. Missing village data is explicitly tracked under "Unknown / Not recorded".
- Procurement Trips & Cost Analysis: Coordinates multi-farmer sourcing runs, segregates groundnut purchase price from trip operating costs, tracks vehicle rental inclusions (`fuelIncluded`, `driverIncluded`), links loading workers (hamali), derives Cost/KG and Cost/43kg Ref Bag, tracks liabilities for unpaid expenses in Money/To Pay, and strictly prevents artificial cost allocations across multi-purchase trips (evaluated at trip level; single-purchase trips allocate 100%).
- Hamali 1-Click Settlement: Instant settlement on Procurement Trip page (`/purchases/trips/[id]`) and Money/To Pay (`/money`) for individual loading workers or entire crew in bulk. Records `ExpensePayment`, updates `Expense` to `PAID`, and atomically creates `WorkerPayment` (`WAGE`) for linked workers in `db.$transaction`, keeping workforce profiles `/workers/[id]` up to date.
- Physical Bag-Wise Weight Tracking & Standard Bag Equivalent: Preserves strict distinction between actual physical bag count (integer bags weighed), actual measured KG (authoritative sum of all bag weights at scale, source of truth for stock and payables), and standard reference bag equivalent (commercial derived metric `Actual KG / ReferenceBagWeightKg`). Supports dynamic unlimited bag entry, Keyboard-first rapid weighing flow, bulk bag helpers (`+5 Bags`, `+10 Bags`), dual weighment modes (bag-wise vs. direct total), supplier-wise breakdowns, and aggregate trip reporting with zero duplicate stock.

## Processing

Processing supports:

- Own mill: We own the mill. After processing, we receive kernels AND husk. Husk is recorded as a separate by-product, creates stock (`StockState.HUSK`), can later be sold, and is tracked separately from kernel stock.
- Monthly rented mill: The mill is rented monthly. The mill operator keeps the husk. We DO NOT receive or own the husk. The system strictly rejects husk outputs and never creates husk stock for our business.
- External mill: We send groundnuts to an external mill. The mill operator keeps the husk. The system strictly rejects husk outputs and never creates husk stock for our business.

No fixed theoretical yield formula.

Record actual input and actual outputs.

Multiple outputs are supported.

Husk is separate from processed kernel stock.

## Sales

Sales support:

- Processed groundnuts
- Raw groundnuts

Processed reference:

50 KG

Raw reference:

43 KG

Multiple sale line items are supported.

Quality and size are independent.

## Payments

Payment methods:

- Cash
- UPI
- Bank transfer

Payment date is mandatory.

Transaction reference is optional.

Payments are additive historical records.

Default allocation:

Oldest outstanding transaction first.

ADMIN can override allocation.

## Credit

Purchases may be unpaid, partially paid or fully paid.

Sales may be unpaid, partially paid or fully paid.

Customer and supplier balances must be calculated from transaction and payment history.

## Stock

Track:

- Raw/processed status
- Quantity KG
- Equivalent bags
- Storage location
- Variety
- Quality
- Size

Stock movements must be recorded.

ADMIN stock adjustments require a reason and audit trail.

## Returns

ADMIN selects the destination for returned stock.

Never automatically choose the destination.

Returned stock value (equivalent bags × sold rate/bag) must be deducted from the Digital Patti, net billable sale total, and customer balance across all linked areas (receivables, reports, dashboard). Invoice `amountDue` stays floored at ₹0 (never negative) and excess collected is displayed explicitly as Customer Credit / Advance for future adjustment.

## Profit

Profit is required.

Processed-purchase profit is only shown after the relevant processing is complete.

Purchase-to-sale traceability is required.

Unsold stock uses current market price for valuation.

Market price ranges are ADMIN-entered and quality-specific.

## External Mills

External mills must be represented as contacts.

External mill processing costs are payables/expenses.

Monthly mill rent is a fixed separate expense.

Do not prorate monthly rent across bags.

## Workers

Support:

- Daily workers
- Monthly workers

Daily work payments may vary by work.

Handpicking may use per-bag payment.

Monthly salary may change.

Attendance is not currently required.

## Expenses & Operating Payables

Incurring an expense does NOT equal paying it.

Operating expenses (transport, mill rent, processing, fuel, food, labour, repairs, etc.) track:
- Amount incurred
- Amount paid
- Amount due
- Payment status (`UNPAID`, `PARTIAL`, `PAID`)

Payments against expenses are additive historical records in an `ExpensePayment` ledger (`paymentDate`, `amount`, `paymentMethod`, reference/notes).

The Money / To Pay dashboard and reports track operating expense payables alongside trade payables, allowing partial or full payment recordings.

Accrual P&L tracks total expenses incurred, while Cashflow / Realized Profit tracks actual cash paid for operating expenses.

## Push Notifications & Business Alerts

Dual-layer notification architecture: In-App Business Alerts center (`/alerts`) and PWA Web Push notifications.

In-app alerts are primary and must continue functioning even if push permission is denied or unsupported.

Strict alert deduplication is enforced via `[userId, eventKey]` unique constraints.

Alert sources:
- Customer receivables due today / overdue (authoritative follow-ups)
- Supplier payables due today / overdue (authoritative follow-ups)
- Expenses due today / overdue (strictly outstanding amount)
- Tasks due today / overdue (authoritative task queries)
- Stock alerts only when configured in `SystemSetting` (`LOW_STOCK_THRESHOLD_BAGS`); no fabricated thresholds
- Processing runs planned / pending

Role segregation:
- ADMIN receives financial and operational alerts.
- DATA_ENTRY receives operational alerts only, strictly excluding sensitive monetary balances.

## AI Business Assistant (Phase 1 & Phase 2: Read-Only Business Tools)

Authoritative natural-language assistant at `/assistant`.

Strictly read-only: User → AI Chat UI/API → LLM → Approved Tool Calls → Server-side Authorization → Existing Domain Services → Prisma → PostgreSQL.

The AI must NEVER receive unrestricted database access or execute arbitrary SQL.

Provider Abstraction & Gemini Provider Architecture:
- Server-side decoupled interface (`LLMProvider`) supporting `MockProvider`, `GeminiProvider` (via official `@google/genai` SDK), and `OpenAIProvider`.
- Connected to Google Gemini with free-tier default model `gemini-2.5-flash` (configurable via `GEMINI_MODEL` or `AI_MODEL`).
- Free-Tier Rate Limiting: Sliding window (15 RPM per user) to safeguard Gemini free tier quota.
- Natural Language Date Resolution: Server-side resolution for today, yesterday, this week, this month, last month, this year, or between two dates using configured business timezone.
- Development Mock Mode: Defaults to offline mock mode when no live API key is present. Never pretends to be a real AI model, flags `[DEVELOPMENT MOCK MODE]`, and verifies the complete tool execution cycle.
- Credential Security & Error Sanitization: Server-only keys; zero client leaks via `NEXT_PUBLIC_*`. Provider errors (invalid key, rate limits, model unavailable, timeouts) are sanitized and mapped to user-friendly messages without leaking keys, paths, or stack traces. Missing provider keys fail gracefully with actionable server notices without crashing.

Approved Tools (20 read-only tools):
*Phase 1 Tools:*
1. `getCurrentStock`
2. `getCustomerReceivables`
3. `getSupplierPayables`
4. `getOverduePayments`
5. `getPurchaseSummary`
6. `getSalesSummary`
7. `getProcessingSummary`
8. `getRealizedProfit`
9. `getTasksDue`
10. `getUnsoldStockValue`

*Phase 2 Expanded Intelligence Tools:*
11. `getPurchaseProfitDetail` (Purchase profitability, investment, linked sales, unsold stock valuation, completeness status)
12. `getStockTraceability` (Full lifecycle Purchase → Raw Stock → Processing Run → Output Kernels & Husk → Godowns → Sales)
13. `getProcurementSummary` (Procurement trips, vehicle/fuel/driver rental inclusions, hamali wages, unit costs, no artificial allocations)
14. `getExpenseSummary` (Incurred vs paid operating expense liabilities across categories)
15. `getMarketPriceSummary` (Benchmark price ranges for raw 43kg and processed 50kg bags; unsold valuation)
16. `getCustomerHistory` (Customer ledger, sales volume, returns deduction, payment history, receivables)
17. `getSupplierHistory` (Farmer profile, volume, 100g sample cracking yield %, payments, payables, village history)
18. `getProcessingAnalysis` (Milling runs, actual outputs; strict Husk Rule: `OWN_MILL` owns husk; `MONTHLY_RENTED_MILL` and `EXTERNAL_MILL` do not)
19. `getPaymentHistory` (Cashflow payments across customers, suppliers, expenses, workers; liquidity distinct from profit)
20. `getBusinessComparison` (Comparative period analysis across purchases, sales revenue, profit, processing, expenses)

Authoritative calculation reuse: Reuses existing domain services and queries. Zero duplicate calculations.

Financial separation:
- Realized profit is strictly derived from purchase-to-sale traceability.
- Unsold stock valuation uses market price ranges and is NOT realized profit or revenue.
- Payment balances (receivables/payables) are separate from profit.

Role authorization:
- ADMIN: Full access to all 20 tools and financial data.
- DATA_ENTRY: Operational read tools only (7 tools: `getCurrentStock`, `getPurchaseSummary`, `getSalesSummary`, `getProcessingSummary`, `getTasksDue`, `getStockTraceability`, `getProcessingAnalysis`). Receivables, payables, profit, and market valuations are strictly rejected server-side.

Auditing:
Every tool execution is recorded in `AuditLog` with `action: AI_QUERY`.

## Absolute Rule

Never invent, reinterpret, simplify or replace a confirmed business workflow.

If a requirement is unclear:

- Do not guess.
- Do not use generic ERP behavior.
- Do not silently choose.
- Report the unresolved decision.