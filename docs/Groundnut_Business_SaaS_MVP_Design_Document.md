**Groundnut Business SaaS**

Procurement, Processing, Inventory & Credit Management Platform

*MVP Design Document — Database, Screens, Scope & Build Plan*

Prepared for: Family business (groundnut procurement, processing & B2B trading)

Prepared as: Product & engineering design document, Version 1.0

Date: September 2026

# 0. Purpose of This Document

This document translates the real, day-to-day workflow of the groundnut procurement, processing and trading business into a concrete software design: a database schema, a screen-by-screen UI plan, a defined MVP scope, and a build roadmap. It is meant to be the single reference used while building the first working version of the product.

The business currently runs on notebooks, paper ‘pattis’, phone calls and memory. The goal of the software is not to force the business into a generic ERP template, but to digitize exactly how the business already works — then make it faster, less error-prone, and give visibility into money, stock and pending work that does not exist today.

# 1. Business Workflow (As Documented)

## 1.1 Two Purchasing Channels

- Direct: a farmer contacts the business owner directly and sells their crop.

- Broker-mediated: the owner calls a broker, who connects him with farmers/suppliers; the deal is negotiated through the broker.

- Roughly a 50/50 split between the two channels.

- A third channel also exists: buying already-processed groundnuts from other traders/processors (B2B) for resale, without any processing step.

## 1.2 Procurement / Weighment

- A transport vehicle travels to the village, along with daily-wage workers and a weighing scale.

- Groundnuts are stuffed into bags and weighed.

- Payment is calculated per 43 kg bag: total kilograms are summed, then divided by 43 to get the equivalent number of bags.

- Actual physical bag weights vary — 43 kg is a reference/settlement unit, not the literal weight of every bag.

- No formal bill is generated at this stage; the deal is recorded on paper as a ‘patti’ (also the term used in procurement).

- Payment to the supplier is by cash, UPI, or rarely bank transfer, and is very often partial — not the full amount is paid immediately.

## 1.3 Storage

- There is no formal batch-numbering system today.

- Groundnuts are placed into physical storage rooms; the owner tracks, from memory, what came from where and which variety it is.

## 1.4 Processing

- Groundnuts are taken out of bags and water is sprayed on them before processing.

- After some hours of waiting, they are moved into machinery that removes the outer shell and grades them by size.

- Further grading is sometimes done manually by daily-wage workers (handpicking).

- Output is categorized by quality and size, each with a different selling price range.

- Processing happens either in the business's own/rented mill (rented monthly, used most often) or at other people's mills, which charge per bag processed.

## 1.5 Sales (B2B)

- Customers are almost entirely other businesses (B2B), not individual retail buyers.

- Deals are made by phone or in person; there is no formal invoice — sales are also recorded as a ‘patti’.

- Payment is largely credit-based: customers pay partial amounts in installments over time, rather than the full amount up front.

- Symmetrically, the business itself often does not pay suppliers the full amount immediately either.

## 1.6 Money Owed (Both Directions)

- Payable: to farmers, to other traders when buying processed stock from them, to outside mills for processing (per bag), and monthly rent for the mill even when it is not actively being used.

- Receivable: from B2B customers, mostly on credit/installments.

## 1.7 Workers

- Daily-wage workers: paid per day worked (procurement trips, processing, handpicking).

- Monthly-wage workers: paid a fixed monthly salary.

## 1.8 Current Record-Keeping

- Everything is recorded in notebooks, paper pattis, or simply remembered.

- There is no calendar or schedule for procurement trips, processing work, deliveries, or payment follow-ups.

# 2. Core Problems This System Must Solve

Every feature in this document maps back to one of these four problems. If a feature does not help with one of these, it should not be in the MVP.

**Problem 1 — Money tracking**

The business cannot easily see how much it owes suppliers/mills/workers, and how much customers owe it — especially with partial, credit and installment-based payments on both sides.

**Problem 2 — Stock visibility**

There is no reliable way to see how much raw stock exists, where it is, what variety/quality it is, how much has been processed, and how much processed stock (by grade) remains.

**Problem 3 — Forgotten follow-ups**

Money to be collected or paid is sometimes simply forgotten. There is no schedule for procurement trips, processing, deliveries or payment due dates.

**Problem 4 — No records / no traceability**

Purchases and sales exist only as paper pattis or memory, making it hard to reconstruct what happened, verify amounts, or analyze the business later.

# 3. Database Design

The schema below is deliberately compact. Rather than creating separate tables for every role (farmer, broker, trader, customer) or forcing a formal batch-numbering system the business doesn't use, the design mirrors how the business actually thinks, while still keeping enough structure underneath for reporting and traceability.

## 3.1 Entity Overview

Core tables in the MVP:

- contacts — farmers, brokers, traders and customers, unified

- purchases — every groundnut purchase (raw or processed, direct or via broker)

- purchase_payments — partial/installment payments made to suppliers

- procurement_trips — village visits: vehicle, workers, linked purchases

- procurement_trip_workers — workers assigned to a trip and their wage

- storage_locations — physical rooms/warehouses

- stock — current quantity by location, variety, quality/grade and status

- processing — a processing run: input stock, mill used, cost

- processing_outputs — graded outputs produced by a processing run

- sales — every sale to a B2B customer

- sale_items — line items within a sale (different grades in one sale)

- sale_payments — partial/installment payments received from customers

- workers — daily-wage and monthly-wage workers

- worker_payments — payments made to workers

- expenses — mill rent and other business expenses

- tasks — follow-ups, deliveries, collections, calendar items

## 3.2 Entity Definitions

### contacts

*One table for every external party the business deals with — farmers, brokers, other traders, and B2B customers — since the same person can play more than one role.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **name** | Contact / business name |
| **phone** | Phone number |
| **location** | Village / town / area |
| **contact_type** | FARMER, BROKER, TRADER, CUSTOMER, or BOTH (if they both supply and buy) |
| **notes** | Free text |
| **created_at / updated_at** | Timestamps |

### purchases

*Every time the business buys raw or already-processed groundnuts, whether direct from a farmer, through a broker, or from another trader.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **purchase_number** | Human-readable reference, e.g. P-00124 |
| **supplier_id** | Foreign key → contacts |
| **purchase_date** | Date of purchase |
| **source_type** | DIRECT_FARMER, BROKER, or OTHER_TRADER |
| **broker_id** | Foreign key → contacts (nullable; set when source_type = BROKER) |
| **variety** | Groundnut variety, e.g. TMV-2 |
| **stock_state** | RAW or PROCESSED (for purchases of already-processed stock) |
| **total_weight_kg** | Actual total weight in kilograms |
| **reference_bag_weight_kg** | Settlement reference weight, default 43 kg (configurable) |
| **equivalent_bags** | Calculated: total_weight_kg ÷ reference_bag_weight_kg |
| **rate_per_bag** | Agreed rate per equivalent bag |
| **total_amount** | equivalent_bags × rate_per_bag |
| **amount_paid** | Running total of payments made (derived from purchase_payments) |
| **amount_due** | total_amount − amount_paid |
| **payment_status** | UNPAID, PARTIAL, PAID |
| **procurement_trip_id** | Foreign key → procurement_trips (nullable) |
| **notes** | Free text, e.g. patti reference |

### purchase_payments

*Individual cash/UPI/bank-transfer payments made toward a purchase, since payment is often partial and spread over time.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **purchase_id** | Foreign key → purchases |
| **payment_date** | Date paid |
| **amount** | Amount paid |
| **payment_method** | CASH, UPI, or BANK_TRANSFER |
| **notes** | Free text |

### procurement_trips

*A single trip to a village to buy and collect groundnuts — vehicle, workers and status, independent of any one purchase (a trip can cover multiple suppliers).*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **trip_date** | Date of the trip |
| **village** | Destination village/area |
| **vehicle** | Vehicle used |
| **driver** | Driver name (optional) |
| **status** | PLANNED, IN_PROGRESS, COMPLETED |
| **notes** | Free text |

### procurement_trip_workers

*Which daily-wage workers were assigned to a trip and what they were paid for it — lets a trip's total cost be calculated.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **trip_id** | Foreign key → procurement_trips |
| **worker_id** | Foreign key → workers |
| **wage_amount** | Amount paid for this trip |

### storage_locations

*Physical rooms/warehouses. Deliberately simple — no forced batch numbers, matching how the business already thinks about stock.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **name** | e.g. Room 1, Warehouse A |
| **description** | Free text |

### stock

*Current quantity sitting in a storage location, by variety and quality/grade. Raw stock and processed stock both live here, distinguished by status.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **storage_location_id** | Foreign key → storage_locations |
| **variety** | Groundnut variety |
| **quality** | Quality description (nullable for raw stock) |
| **size_grade** | Grade A / B / C etc. (nullable for raw stock) |
| **quantity_kg** | Current weight in kilograms |
| **equivalent_bags** | Current weight expressed in equivalent bags |
| **status** | RAW or PROCESSED |
| **source_purchase_id** | Foreign key → purchases (traceability, nullable) |
| **source_processing_output_id** | Foreign key → processing_outputs (nullable) |
| **notes** | Free text |

### processing

*One processing run: a quantity of raw stock sent through de-shelling and grading, either in-house or at an outside mill.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **processing_date** | Date |
| **source_stock_id** | Foreign key → stock (the raw stock being processed) |
| **input_quantity_kg** | Weight going into processing |
| **input_equivalent_bags** | Equivalent bags going into processing |
| **mill_type** | OWN_MILL, MONTHLY_RENTED_MILL, or EXTERNAL_MILL |
| **external_mill_name** | Name of outside mill (nullable) |
| **processing_rate_per_bag** | Rate charged per bag (nullable for own/rented mill) |
| **processing_cost** | input_equivalent_bags × processing_rate_per_bag (external only) |
| **status** | PLANNED, IN_PROGRESS, COMPLETED |
| **notes** | Free text |

### processing_outputs

*The graded outputs produced by one processing run — a single run typically produces several grades plus a wastage/loss line.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **processing_id** | Foreign key → processing |
| **quality** | Quality label |
| **size_grade** | Grade A / B / C / Waste |
| **quantity_kg** | Output weight in kilograms |
| **equivalent_bags** | Output in equivalent bags |
| **storage_location_id** | Foreign key → storage_locations (where the output is stored) |

### sales

*A sale to a B2B customer. A single sale can include multiple grades, so line items live in sale_items.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **sale_number** | Human-readable reference, e.g. S-00087 |
| **customer_id** | Foreign key → contacts |
| **sale_date** | Date of sale |
| **total_amount** | Sum of sale_items amounts |
| **amount_received** | Running total from sale_payments |
| **amount_due** | total_amount − amount_received |
| **payment_status** | UNPAID, PARTIAL, PAID |
| **notes** | Free text, e.g. patti reference |

### sale_items

*One line within a sale — a specific grade, quantity and rate.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **sale_id** | Foreign key → sales |
| **quality** | Quality label |
| **size_grade** | Grade A / B / C |
| **quantity_kg** | Quantity sold, in kilograms |
| **equivalent_bags** | Quantity sold, in equivalent bags |
| **rate_per_bag** | Agreed rate |
| **amount** | equivalent_bags × rate_per_bag |

### sale_payments

*Individual payments received from a customer — supports the credit/installment model.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **sale_id** | Foreign key → sales |
| **payment_date** | Date received |
| **amount** | Amount received |
| **payment_method** | CASH, UPI, or BANK_TRANSFER |
| **notes** | Free text |

### workers

*Daily-wage and monthly-wage workers.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **name** | Worker name |
| **phone** | Phone number |
| **worker_type** | DAILY or MONTHLY |
| **daily_wage** | Standard daily rate (nullable for monthly workers) |
| **monthly_salary** | Fixed monthly salary (nullable for daily workers) |
| **active** | Whether currently working with the business |
| **notes** | Free text |

### worker_payments

*Payments made to a worker — daily wages, monthly salary, or advances.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **worker_id** | Foreign key → workers |
| **payment_date** | Date paid |
| **amount** | Amount paid |
| **payment_type** | WAGE, SALARY, or ADVANCE |
| **notes** | Free text |

### expenses

*Miscellaneous business expenses, most importantly monthly mill rent (paid whether or not the mill was used that month).*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **expense_date** | Date |
| **category** | MILL_RENT, TRANSPORT, FUEL, PROCESSING, LABOUR, OTHER |
| **description** | Free text |
| **amount** | Amount |
| **payment_method** | CASH, UPI, or BANK_TRANSFER |
| **notes** | Free text |

### tasks

*Follow-ups and schedule items — directly addresses the ‘we forget things’ problem and powers the calendar/dashboard.*

| **Field** | **Description** |
| --- | --- |
| **id** | Primary key |
| **title** | Short description, e.g. ‘Collect ₹75,000 from Ravi Traders’ |
| **description** | Longer detail (optional) |
| **task_type** | COLLECT_PAYMENT, PAY_SUPPLIER, DELIVERY, PROCUREMENT, PROCESSING, OTHER |
| **due_date** | When it's due |
| **priority** | LOW, MEDIUM, HIGH |
| **status** | PENDING, DONE, OVERDUE |
| **related_contact_id** | Foreign key → contacts (nullable) |
| **related_purchase_id** | Foreign key → purchases (nullable) |
| **related_sale_id** | Foreign key → sales (nullable) |
| **notes** | Free text |

## 3.3 Key Design Decisions

- A single contacts table (not separate Farmer/Broker/Trader/Customer tables) since the same person can play multiple roles, and contact_type = BOTH covers that.

- Weight is always stored in kilograms first; ‘equivalent bags’ is a calculated, configurable convenience field (default reference weight 43 kg), never the source of truth.

- No forced batch numbers — stock is tracked by storage_location + variety + quality/grade, matching how the business already thinks, while source_purchase_id / source_processing_output_id preserve traceability underneath.

- Payments are separate tables (purchase_payments, sale_payments) rather than single fields, because both procurement and sales are largely credit/installment-based.

- processing and processing_outputs are split because one processing run typically yields several output grades plus a wastage/loss line.

- tasks is a general-purpose table that can link to a contact, a purchase, or a sale, so ‘collect payment’, ‘deliver stock’, and ‘go on a procurement trip’ are all the same underlying concept.

# 4. Screen / UI Design

Navigation is kept short and business-language-first, so the owner can understand the app without training.

## 4.1 Navigation Structure

- Dashboard

- Purchases — All Purchases, New Purchase, Procurement Trips

- Stock — Current Stock, Storage Rooms, Processing

- Sales — All Sales, New Sale, Customers

- Money — To Receive, To Pay, Payments

- Workers — Workers, Payments

- Tasks / Calendar

- Reports — Sales, Purchases, Stock, Profit

- Settings — reference bag weight, storage rooms, grades, users

## 4.2 Dashboard

The most important screen — designed to answer, in one glance each morning: what's happening today, what's owed, what's due, and how much stock is on hand.

- Top summary cards: Amount to Receive, Amount to Pay, Raw Stock (bags), Processed Stock (bags).

- Today's Work: scheduled procurement trips, processing runs, and deliveries, pulled from tasks / procurement_trips / processing.

- Payment Follow-ups: customers with amounts due today, tomorrow, or overdue, sorted by urgency.

- Quick actions: New Purchase, New Sale, New Task.

## 4.3 Purchases

- New Purchase form: supplier (searchable contact picker, add-new inline), source type, variety, total weight in kg (auto-calculates equivalent bags using the configured reference weight), rate per bag, total amount, initial payment (optional), notes.

- All Purchases list: filterable by supplier, date range, payment status; shows amount due at a glance.

- Purchase detail: full breakdown, linked procurement trip, and a payment history section with an ‘Add Payment’ action.

- Procurement Trips: calendar/list of village trips, assigned vehicle and workers, linked purchases, status.

## 4.4 Stock

- Current Stock: grouped by storage room, then by variety/quality/grade, showing kg and equivalent bags, split into Raw and Processed.

- Storage Rooms: simple list/detail per room showing what's physically in it right now.

- Processing: list of processing runs (planned / in progress / completed); starting a run selects source stock and mill type; completing a run records output grades, which are added back to stock automatically.

## 4.5 Sales

- New Sale form: customer (searchable, add-new inline), one or more line items (grade, quantity, rate), auto-calculated total, initial payment (optional).

- All Sales list: filterable by customer, date, payment status; amount due shown directly.

- Sale detail: line items, payment history, ‘Add Payment’ action, and a printable/shareable digital patti.

- Customers: contact list filtered to CUSTOMER/BOTH, each showing total sales, total received, and current outstanding balance.

## 4.6 Money

- To Receive: every customer with an outstanding balance, sorted by due date/oldest first, with one-tap ‘Add Payment’.

- To Pay: every supplier/mill/worker with an outstanding balance, same treatment.

- Payments: a combined, filterable ledger of every payment made or received, across purchases, sales, workers and expenses.

## 4.7 Workers

- Workers list: daily vs monthly, active/inactive, with running balance owed.

- Worker detail: payment history, add wage/salary/advance payment.

## 4.8 Tasks / Calendar

- Calendar view (day/week) of trips, processing runs, deliveries and payment follow-ups.

- Simple task list with due date, priority and status; can be created standalone or auto-generated (e.g. a sale with a due balance creates a follow-up task).

## 4.9 Reports

- Purchases: totals by supplier, by variety, by period.

- Sales: totals by customer, by grade, by period.

- Stock: current snapshot and movement over time.

- Profit (basic): purchase cost + processing cost + relevant labour — vs. sales revenue, by period.

# 5. MVP Scope

The MVP is scoped to solve the four core problems in Section 2 — nothing more. Everything else is deliberately deferred.

## 5.1 In Scope for V1

- Contacts (farmers, brokers, traders, customers)

- Purchases + partial/installment payments

- Procurement trips (vehicle + workers)

- Stock (raw + processed, by storage room)

- Processing runs + graded outputs

- Sales + partial/installment payments

- Workers + worker payments

- Basic expenses (mill rent, etc.)

- Tasks / calendar

- Dashboard

- Basic reports (purchases, sales, stock, profit)

## 5.2 Explicitly Out of Scope for V1

- AI assistant / natural-language querying

- Formal accounting / GST compliance

- Payroll automation

- Multi-company / multi-branch support

- Customer-facing portal or app

- Native mobile app (a mobile-friendly web app is sufficient for V1)

- WhatsApp/SMS automation

- Advanced analytics / forecasting

- Multi-tenant SaaS billing (only relevant once this is offered to other businesses)

## 5.3 MVP Success Criteria

The MVP is successful if, after a few weeks of real use, the owner can answer these questions from the app in under 10 seconds, without checking a notebook or calling anyone:

- How much money do I owe right now, and to whom?

- How much money is owed to me right now, and by whom?

- How much raw stock and processed stock (by grade) do I currently have?

- What do I need to do today?

# 6. Technical Stack & Architecture

## 6.1 Recommended Stack

| **Field** | **Description** |
| --- | --- |
| **Frontend** | Next.js + TypeScript + Tailwind CSS |
| **Backend** | Next.js server actions / API routes (no separate backend service needed for V1) |
| **Database** | PostgreSQL |
| **ORM** | Prisma |
| **Authentication** | Simple email/password (single business, few users) for V1 |
| **Hosting** | Vercel (app) + a managed PostgreSQL provider (e.g. Supabase/Neon/Railway) |

## 6.2 Why This Stack

- Single codebase (frontend + backend together) — fastest to build and deploy as a student/solo developer.

- Prisma + PostgreSQL maps cleanly onto the schema in Section 3 and gives type-safe queries.

- No need for microservices, containers or orchestration at this stage — one business, modest data volume, a handful of users.

- This stack scales fine to ‘multiple businesses using the same product’ later (Section 8) via a tenant/business_id column, without a rewrite.

## 6.3 Build Order (Vertical Slices)

Build in complete vertical slices — database → logic → screen — for one area at a time, rather than building all database tables first or all screens first. This means something usable exists after every phase.

| **Phase** | **Delivers** |
| --- | --- |
| Phase 1 | Auth, app shell, Contacts |
| Phase 2 | Purchases, purchase payments, supplier balances |
| Phase 3 | Storage, Stock, Processing, processing outputs |
| Phase 4 | Customers, Sales, sale payments, receivables |
| Phase 5 | Workers, worker payments, Expenses, payables |
| Phase 6 | Tasks, Calendar, full Dashboard |
| Phase 7 | Reports: purchases, sales, stock, profit |

# 7. Example End-to-End Transaction

A worked example showing how one purchase flows through the whole system, to sanity-check the schema against reality.

**1. Procurement trip**

A trip is created to Village A on a given date, with a vehicle and 4 daily-wage workers assigned.

**2. Purchase**

A purchase is recorded against that trip: supplier = a farmer, source = DIRECT_FARMER, variety = TMV-2, total weight = 4,300 kg, reference weight = 43 kg → equivalent bags = 100, rate = ₹5,000/bag → total = ₹5,00,000. An initial payment of ₹2,00,000 is recorded, leaving ₹3,00,000 due — this automatically creates a ‘Pay supplier’ task.

**3. Stock**

100 equivalent bags of raw TMV-2 stock are added to Storage Room 1, linked back to this purchase.

**4. Processing**

A processing run is started using that stock, at the own/rented mill. On completion, outputs are recorded: Grade A – 40 bags, Grade B – 35 bags, Grade C – 20 bags, Loss – 5 bags. Each output updates Stock (as PROCESSED) in the relevant storage room.

**5. Sale**

A sale is created for a B2B customer: 15 bags of Grade A at an agreed rate, totalling a given amount. A partial payment is received, leaving a balance — which creates a ‘Collect payment’ task with a due date.

**6. Dashboard reflects all of it**

The next morning, the dashboard shows the remaining amount payable to the farmer, the remaining amount receivable from the customer, updated stock across all grades, and both follow-up tasks.

# 8. Future Roadmap (Post-MVP)

## 8.1 Phased Evolution

| **Stage** | **Focus** |
| --- | --- |
| V1 (this document) | Digital record-keeping for procurement, processing, sales, money and tasks |
| V2 | Deeper operations management — richer processing workflow (prep / spraying / waiting / machine / handpicking as trackable stages) |
| V3 | Accounting integration, better reporting |
| V4 | Analytics: purchase trends, best customers/suppliers, margin by grade, stock trend over time |
| V5 | AI layer: ‘Ask your business’ — natural-language questions answered from real business data |
| V6 | Generalize into a multi-tenant SaaS for other groundnut/oilseed traders and processors |

## 8.2 Example Future AI Queries

- “Who hasn't paid me?”

- “Which customers bought the most this month?”

- “How much groundnut did we buy last week?”

- “Which grade gave the best margin?”

- “What is my current stock?”

Note: this only becomes powerful once the underlying data (Sections 3–5) is being entered consistently. AI is intentionally the last layer, not the first.

# 9. Items to Validate With the Business Owner Before/During Build

- Confirm the reference bag weight is always 43 kg for every variety, or whether it varies.

- Confirm how loss/wastage during processing should be handled in reporting (counted as cost, or ignored).

- Confirm whether daily-wage workers are paid per trip/task or per day regardless of task.

- Confirm whether mill rent is a fixed monthly amount or varies.

- Decide the very first screen to put in front of the owner — recommendation: Purchases + Money, since that is the most painful gap today.

- Agree on device usage — is this mainly used on a phone, so the UI should be mobile-first from day one.

*End of document — Version 1.0*