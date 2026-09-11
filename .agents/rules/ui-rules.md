---
trigger: always_on
---

# Groundnut SaaS UI Rules

## 1. Primary User

The primary user is a business owner who:

- is not a technical user
- primarily uses a smartphone
- may use the application from villages
- may have poor network connectivity
- is used to notebooks, paper pattis, phone calls and memory

The UI must therefore be simple and fast.

## 2. Mobile First

Design for mobile first.

Do not design desktop screens first and shrink them afterward.

Use:

- large tap targets
- readable text
- simple forms
- minimal typing
- searchable selectors
- obvious actions
- responsive layouts

The application must still work well on desktop.

## 3. Business Language

Use language the owner understands.

Prefer:

- To Receive
- To Pay
- Purchase
- Sale
- Patti
- Stock
- Processing
- Payment
- Follow-up

Avoid unnecessary accounting or enterprise terminology.

Do not make the user understand technical database concepts.

## 4. Dashboard

The dashboard should answer these questions immediately:

1. How much money should I receive?
2. How much money do I need to pay?
3. How much raw stock do I have?
4. How much processed stock do I have?
5. What needs to happen today?
6. Who needs a payment follow-up?

Do not overload the dashboard with unnecessary analytics in V1.

## 5. Forms

Forms should be short.

Use progressive disclosure when necessary.

Example purchase flow:

Supplier
→ Source
→ Variety
→ Weight
→ Rate
→ Payment
→ Storage
→ Save

Equivalent bags should be calculated automatically.

Never ask the user to manually calculate 43 kg divisions.

## 6. Contact Selection

Use searchable contact selectors.

Allow adding a new contact from relevant transaction screens.

Avoid forcing users to leave a purchase form just to create a contact.

## 7. Money Screens

The user should quickly understand:

TOTAL
PAID
DUE

Do not hide outstanding balances inside complicated tables.

For Receivables:

Customer
→ Total Due
→ Last Payment
→ Next Follow-up
→ Add Payment

For Payables:

Supplier/Party
→ Total Due
→ Last Payment
→ Add Payment

## 8. Stock

Show stock in business terms.

Group by:

Storage Room
→ Variety
→ Quality
→ Size/Grade

Clearly distinguish:

RAW

and

PROCESSED

Do not expose batch-number concepts.

## 9. Processing

The processing UI should reflect the real workflow.

At minimum:

Select raw stock
→ Select mill
→ Enter input
→ Process
→ Enter outputs
→ Save

Do not add unnecessary manufacturing/ERP concepts.

## 10. Error Messages

Errors must be written in business language.

Bad:

"PrismaTransactionValidationError"

Good:

"Could not save payment. Please try again."

Bad:

"Insufficient inventory constraint violation."

Good:

"Not enough Grade A stock available."

Never expose raw stack traces to the owner.

## 11. Connectivity

Forms should:

- show submitting state
- show success clearly
- show failure clearly
- allow retrying

Do not claim that V1 supports full offline sync.

Offline-first synchronization is deferred.

## 12. Digital Patti

Where applicable, provide a simple printable/shareable transaction view.

It should feel familiar to the owner rather than like a complicated accounting invoice.

## 13. Avoid Feature Creep

Do not add:

- AI chat
- complex charts
- advanced accounting screens
- unnecessary settings
- enterprise dashboards

unless explicitly requested.

The first goal is adoption by the actual business owner.
