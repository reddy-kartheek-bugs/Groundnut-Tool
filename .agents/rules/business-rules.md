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

## Units

Actual KG is always the source of truth. Equivalent bags must be calculated from actual KG (`actual KG / referenceBagWeightKg`).

- Raw stage (Up to Processing): Each purchase lot preserves its own purchase reference bag weight (e.g. 40kg, 42kg, 43kg, 45kg) as entered when bought. This weight is preserved throughout storage room transfers, stock adjustments, and partial processing deductions (so remaining bags do NOT revert to 43kg).
- Processed stage (From Processing Onwards): Once processed/milled into kernels, everything is standardized into 50 KG per bag (`PROCESSED_REFERENCE_BAG_WEIGHT_KG`).
- Sales: Raw groundnut sales default to the source stock lot's reference bag weight or allow editing per line item; processed sales use standard 50kg.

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

Returned stock value (equivalent bags × sold rate/bag) must be deducted from the Digital Patti, net billable sale total, and customer balance across all linked areas (receivables, reports, dashboard). Excess collected forms customer credit.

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

Multi-device push subscriptions are supported per user, with automatic purging of stale 404/410 subscriptions.

## Absolute Rule

Never invent, reinterpret, simplify or replace a confirmed business workflow.

If a requirement is unclear:

- Do not guess.
- Do not use generic ERP behavior.
- Do not silently choose.
- Report the unresolved decision.