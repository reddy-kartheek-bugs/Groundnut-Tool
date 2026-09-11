---
trigger: always_on
---

# Groundnut SaaS Business Rules

These rules are NON-NEGOTIABLE.

The business workflow described in:

- docs/PRD.md
- docs/MVP-design-doc.md
- docs/architecture-doc.md

is the source of truth.

Never replace the real business workflow with generic ERP assumptions.

## 1. Business Model

This is a groundnut procurement, processing and B2B trading business.

The business:

- Buys raw groundnuts directly from farmers.
- Buys raw groundnuts through intermediary brokers.
- Sometimes buys already-processed groundnuts from other traders/processors.
- Processes raw groundnuts.
- Removes the outer shell.
- Grades groundnuts by size.
- Sometimes performs additional manual handpicking/grading.
- Stores raw and processed stock in physical storage rooms.
- Sells mainly to B2B customers.
- Frequently operates using credit and installment payments.

Do not assume this is a retail POS system.

## 2. Contacts

Use one unified contacts table.

A contact may be:

- FARMER
- BROKER
- TRADER
- CUSTOMER
- BOTH

Do not create separate Farmer, Broker, Trader and Customer entities unless explicitly requested.

The same real-world person/business can have multiple relationships.

## 3. Procurement

Purchases may come from:

- DIRECT_FARMER
- BROKER
- OTHER_TRADER

If the source is BROKER, the broker must be captured.

A procurement trip may contain multiple purchases.

A purchase may optionally belong to a procurement trip.

## 4. Weight

Actual physical weight is always stored in kilograms.

`equivalent_bags` is calculated:

equivalent_bags = total_weight_kg / reference_bag_weight_kg

The default reference weight for RAW groundnut pods is 43 kg.

The default reference weight for PROCESSED groundnut kernels is 50 kg.

These are settlement/reference units (43 kg for raw procurement, 50 kg for processed trading).

It does NOT mean every physical bag weighs exactly 43 kg or 50 kg.

Never allow users to directly enter equivalent_bags.

Never use equivalent_bags as the source of truth.

The reference bag weight must eventually be configurable through Settings.

If the exact business rule is uncertain, do not silently invent one.

Add:

TODO: confirm with business owner.

## 5. Money

Purchases and sales are frequently credit-based.

Payments can be:

- zero
- one
- many

Never assume full payment at transaction creation.

Purchase payments are stored separately from purchases.

Sale payments are stored separately from sales.

Every payment is an additive transaction.

Never overwrite payment history.

Amount due must always be calculated from the transaction and its payment records.

## 6. Negative Balances

Never allow:

- amount_due < 0
- stock quantity < 0

This must be enforced at the application/data layer.

UI validation alone is NOT sufficient.

Financial and stock mutations must use database transactions.

## 7. Stock

Stock is physically organized by storage location.

The business does NOT currently use formal batch numbers.

Do not force batch-number terminology into the UI.

Track stock using:

- storage location
- variety
- quality
- size/grade
- RAW or PROCESSED status

Internal source references may exist for traceability.

Preserve:

- source_purchase_id
- source_processing_output_id

where applicable.

## 8. Processing

Processing starts from RAW stock.

A processing run records:

- source stock
- input quantity
- mill type
- processing cost where applicable
- outputs
- status

Mill types:

- OWN_MILL
- MONTHLY_RENTED_MILL
- EXTERNAL_MILL

External mills may charge per equivalent bag.

A completed processing run must:

1. Record processing outputs.
2. Add processed stock.
3. Reduce the source raw stock.
4. Preserve traceability.
5. Reconcile input/output quantities according to the documented loss/wastage model.

Do not invent a yield formula.

If loss treatment is unclear, mark it as a TODO for the owner.

## 9. Sales

Sales are primarily B2B.

A sale can contain multiple grades.

Example:

Grade A
Grade B
Grade C

Each line item has its own:

- quantity
- grade
- rate
- amount

Processed stock must be reduced when stock is sold.

Never allow a sale to consume more stock than is available.

## 10. Receivables

A customer may pay in installments.

The system must show:

- total sale amount
- total received
- outstanding amount
- payment history

When a sale has an outstanding balance, the system should create a payment follow-up task according to the documented requirements.

## 11. Payables

The business may owe money to:

- farmers
- brokers/traders where applicable
- other processors/traders
- external mills
- workers
- mill rental providers

Do not limit Payables to farmers only.

## 12. Workers

Two worker types exist:

- DAILY
- MONTHLY

Daily workers may be involved in:

- village procurement trips
- processing
- handpicking/grading

Monthly workers receive a monthly salary.

Do not assume the exact daily-worker calculation until confirmed.

## 13. Expenses

Expenses may include:

- MILL_RENT
- TRANSPORT
- FUEL
- PROCESSING
- LABOUR
- OTHER

Monthly mill rent may exist even when the mill is not actively used.

Do not assume the exact rental calculation if it has not been confirmed.

## 14. Tasks

Tasks exist because important work is currently forgotten.

Tasks may represent:

- collecting customer payment
- paying supplier
- procurement trip
- processing
- delivery
- other work

Tasks need:

- title
- due date
- priority
- status

Payment follow-ups should be represented as tasks rather than relying on memory.

## 15. Do Not Invent

When the documentation says something is an open question:

DO NOT GUESS.

Check the Open Questions section of docs/PRD.md.

Use a documented default if one exists and leave a TODO asking for confirmation.

The real business owner is the authority for unresolved business rules.
