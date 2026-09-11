**Product Requirements Document**

Groundnut Business SaaS — V1 (MVP)

*Procurement, Processing, Inventory & Credit Management Platform*

Document: PRD, Version 1.0

Related documents: MVP Design Document (schema, screens, scope) · System & Product Architecture Document

Tech stack: Next.js + TypeScript, Tailwind CSS, PostgreSQL, Prisma, Vercel

Date: September 2026 · Owner: [Your name], Product & Engineering

# 1. Overview

## 1.1 Product Summary

A web application (mobile-first) that digitizes the family groundnut procurement, processing and B2B trading business — replacing notebooks, paper ‘pattis’ and memory with a single system for tracking purchases, stock, processing, sales, money owed in both directions, and daily follow-ups.

## 1.2 Background

The business currently runs entirely on paper and memory. There is no reliable way to see how much stock exists, how much money is owed or due, or what needs to happen today. This has caused missed payment collections, no traceability of transactions, and no way to analyze the business over time. Full workflow and problem discovery is documented in the MVP Design Document, Sections 1–2.

## 1.3 Why Now

- The owner (the requester's father) is actively losing time and money to manual tracking — this is not speculative, the pain is present today.

- The requester has the technical ability to build it directly, with a real, motivated first user (family) willing to give fast feedback.

- Built correctly, V1 becomes the foundation for a genuine multi-tenant SaaS for other groundnut/oilseed traders later (see Section 10).

# 2. Goals & Objectives

## 2.1 Business Goals

- Eliminate reliance on notebooks/memory for money, stock and follow-ups within the household business.

- Reduce missed or forgotten payment collections to near zero.

- Create a reusable, provable product that can later be offered to other similar businesses.

## 2.2 Product Goals (V1)

- Give the owner a single place to record every purchase, sale, processing run and payment.

- Make ‘what do I owe / what is owed to me’ answerable in seconds, not a phone call or a notebook search.

- Make ‘what do I have in stock, and in what grade’ answerable in seconds.

- Surface today's work and follow-ups automatically, without the owner needing to remember them.

## 2.3 Non-Goals (V1)

- This is not an accounting/GST-compliance system (deferred to V3, see MVP doc Section 8).

- This is not a multi-business SaaS yet — V1 is single-tenant, built for one business.

- This is not an AI product yet — AI is explicitly the last layer, once real data exists (MVP doc Section 8.2).

# 3. Success Metrics

| **Metric** | **Target for V1** | **How it's measured** |
| --- | --- | --- |
| Time to answer ‘what do I owe / what's owed to me’ | < 10 seconds, in-app | Manual test with the owner after 2–3 weeks of use |
| Transactions recorded in-app vs. on paper | ≥ 90% of purchases and sales | Owner self-report / spot check against remaining paper pattis |
| Missed payment collections | Reduced to near zero after 1 month | Compare overdue Tasks list against owner's recollection of missed follow-ups |
| Daily active use by the owner | Opens the app daily within 2 weeks of launch | Basic usage tracking (last login / last action timestamp) |
| Stock discrepancy vs. physical count | < 5% variance | Manual physical stock count vs. app total, monthly |

These map directly to the MVP Success Criteria in Section 5.3 of the MVP Design Document — this PRD adds measurable targets on top of those qualitative criteria.

# 4. Users & Personas

### Persona 1 — The Owner (Primary User)

- Runs procurement, processing and sales decisions personally.

- Not a technical user; uses a phone as the primary device, often in the field (villages, mills).

- Currently tracks everything from memory and paper — low tolerance for complicated screens or jargon.

- Main need: fast entry during/after a transaction, and instant answers about money and stock.

### Persona 2 — Trusted Staff (Secondary User, later)

- May help record procurement trips, processing runs, or deliveries.

- Same permission level as the Owner in V1 (no role separation yet — see Architecture doc Section 5.2).

### Persona 3 — Future Business Customer (Post-V1, not in scope now)

- Other groundnut/oilseed traders and processors with a near-identical workflow, once the product is generalized (Section 10).

# 5. Scope

## 5.1 In Scope (V1)

- Contacts (farmers, brokers, traders, customers)

- Purchases + partial/installment payments

- Procurement trips (vehicle + workers)

- Stock (raw + processed, by storage room)

- Processing runs + graded outputs

- Sales + partial/installment payments

- Workers + worker payments

- Basic expenses (mill rent, etc.)

- Tasks / calendar, including auto-generated payment follow-ups

- Dashboard

- Basic reports (purchases, sales, stock, profit)

## 5.2 Out of Scope (V1)

- AI assistant / natural-language querying

- Formal accounting / GST compliance

- Payroll automation

- Multi-company / multi-branch / multi-tenant support

- Customer-facing portal or app

- Native mobile app (mobile-friendly web app only)

- WhatsApp/SMS automation

- Offline-first sync (basic retry/error handling only — see Architecture doc Section 6.1)

- Subscription billing (only relevant once offered to other businesses)

# 6. User Stories & Priority

Priority key: Must = required for V1 to be usable at all · Should = strongly wanted, can slip a phase if needed · Could = nice to have, first thing cut under time pressure.

### 6.1 Procurement

| **As the owner, I want to…** | **So that…** | **Priority** |
| --- | --- | --- |
| record a new purchase with weight in kg and see the equivalent bags calculated automatically | I don't have to do the 43kg division by hand | Must |
| record a purchase as direct-from-farmer or through a broker, and capture the broker if used | I know exactly how each deal was made | Must |
| record a partial payment against a purchase | the balance is always accurate, matching how I actually pay suppliers | Must |
| plan a procurement trip with a vehicle and workers assigned | I know what's happening today before I leave | Should |
| change the reference bag weight in Settings | the app still works if the standard unit ever changes | Could |

### 6.2 Stock & Processing

| **As the owner, I want to…** | **So that…** | **Priority** |
| --- | --- | --- |
| see current stock by storage room, split into raw and processed | I always know what physically exists and where | Must |
| start a processing run from existing raw stock and record graded outputs when it's done | processed stock (by grade) is tracked automatically | Must |
| record whether processing happened at my own/rented mill or an outside mill, and the per-bag cost if outside | I know my true processing cost | Must |
| see the loss/wastage from a processing run | I understand my actual yield per batch | Should |

### 6.3 Sales & Money

| **As the owner, I want to…** | **So that…** | **Priority** |
| --- | --- | --- |
| record a sale with one or more grades to a B2B customer | I capture a mixed-grade order in one transaction | Must |
| record a partial/installment payment against a sale | the outstanding balance is always correct, matching how customers actually pay | Must |
| see a single screen of everyone who owes me money, sorted by due date | I never forget to follow up | Must |
| see a single screen of everyone I owe money to | I know my true payables at a glance | Must |
| see a printable/shareable digital patti for a sale or purchase | I have something to hand a customer or supplier if asked | Should |

### 6.4 Workers, Expenses & Tasks

| **As the owner, I want to…** | **So that…** | **Priority** |
| --- | --- | --- |
| record daily-wage and monthly-wage worker payments | I know exactly what I've paid and what's still owed to workers | Must |
| record recurring expenses like monthly mill rent | my true costs are captured even when the mill isn't in active use that month | Should |
| have a follow-up task created automatically when a sale is left with a balance due | I don't have to remember to chase payment myself | Must |
| see a calendar of today's and this week's procurement, processing, deliveries and follow-ups | I can plan my day in one glance | Should |

### 6.5 Dashboard & Reports

| **As the owner, I want to…** | **So that…** | **Priority** |
| --- | --- | --- |
| see total amount to receive and to pay the moment I open the app | I start every day knowing my cash position | Must |
| see today's scheduled trips, processing and deliveries on the dashboard | nothing today gets missed | Must |
| view basic reports on purchases, sales and stock over a date range | I can review the month/season, not just today | Should |
| view an estimated profit report (revenue minus purchase + processing + labour cost) | I understand whether the business is actually making money, not just guessing | Should |

# 7. Functional Requirements

Each requirement traces back to the schema and screens defined in the MVP Design Document (Sections 3–4) and the modules defined in the Architecture Document (Section 3). This section states the requirement as a rule the system must enforce, not just a feature description.

### 7.1 Procurement

| **ID** | **Requirement** | **Priority** |
| --- | --- | --- |
| FR-1.1 | System shall calculate equivalent_bags = total_weight_kg ÷ reference_bag_weight_kg automatically on purchase entry. | Must |
| FR-1.2 | System shall support source_type of Direct Farmer, Broker, or Other Trader, capturing the broker contact when applicable. | Must |
| FR-1.3 | System shall allow zero, one, or many partial payments against a purchase, recalculating amount_due after each. | Must |
| FR-1.4 | System shall prevent a payment that would make amount_due negative. | Must |
| FR-1.5 | System shall allow a purchase to optionally link to a procurement trip. | Should |

### 7.2 Stock & Processing

| **ID** | **Requirement** | **Priority** |
| --- | --- | --- |
| FR-2.1 | System shall track stock quantity by storage location, variety, quality/grade and status (raw/processed). | Must |
| FR-2.2 | System shall never allow stock quantity to go below zero for any deduction (processing input, sale). | Must |
| FR-2.3 | System shall record a processing run's input stock, mill type, and (for external mills) processing cost. | Must |
| FR-2.4 | On completing a processing run, system shall create new stock entries for every declared output grade and reduce the source raw stock accordingly. | Must |
| FR-2.5 | System shall retain a traceable link from processed stock back to its source purchase and/or processing run. | Should |

### 7.3 Sales & Money

| **ID** | **Requirement** | **Priority** |
| --- | --- | --- |
| FR-3.1 | System shall support a single sale containing multiple line items across different grades. | Must |
| FR-3.2 | System shall deduct sold quantities from processed stock at the time of sale. | Must |
| FR-3.3 | System shall allow zero, one, or many partial payments against a sale, recalculating amount_due after each. | Must |
| FR-3.4 | System shall automatically create a Collect Payment task when a sale is saved with amount_due > 0. | Must |
| FR-3.5 | System shall provide a single Receivables view (all customers with balance) and a single Payables view (all suppliers/mills/workers with balance). | Must |

### 7.4 Workers, Expenses & Tasks

| **ID** | **Requirement** | **Priority** |
| --- | --- | --- |
| FR-4.1 | System shall support daily-wage and monthly-wage worker types with independent payment records. | Must |
| FR-4.2 | System shall allow recording of recurring expenses (e.g. mill rent) independent of any single transaction. | Should |
| FR-4.3 | System shall support manually created tasks with a due date, priority and status, in addition to auto-created ones. | Must |
| FR-4.4 | System shall mark a task Overdue automatically once its due date has passed without being marked Done. | Should |

### 7.5 Dashboard & Reporting

| **ID** | **Requirement** | **Priority** |
| --- | --- | --- |
| FR-5.1 | System shall display total amount to receive and total amount to pay on the dashboard, computed live from open balances. | Must |
| FR-5.2 | System shall display today's scheduled procurement trips, processing runs and deliveries on the dashboard. | Must |
| FR-5.3 | System shall display current raw and processed stock totals (by grade) on the dashboard. | Must |
| FR-5.4 | System shall provide filterable reports for purchases, sales and stock by date range and by contact. | Should |
| FR-5.5 | System shall provide a basic profit report: sales revenue minus purchase cost, processing cost and recorded labour cost, for a given period. | Should |

# 8. Non-Functional Requirements

Full detail lives in the Architecture Document (Section 6); summarized here as product requirements.

| **Category** | **Requirement** |
| --- | --- |
| Usability | Mobile-first; usable by a non-technical owner with minimal training; business language, not accounting jargon. |
| Reliability | Financial writes (payments, totals) must be atomic — a failure must never leave amount_due out of sync with recorded payments. |
| Connectivity | Forms must fail clearly and be retryable on a poor village network connection; no silent data loss. |
| Security | All screens behind login; HTTPS everywhere; secrets never in source control. |
| Data safety | Automated daily database backups from day one — this is financial and stock data. |
| Performance | Dashboard and list views should load in under ~2 seconds on a typical mobile connection at expected V1 data volumes. |
| Auditability | Every payment and stock movement is an additive record, never an overwrite, preserving history. |

# 9. Assumptions & Constraints

## 9.1 Assumptions

- The owner and any staff have a smartphone with a browser and at least intermittent internet access.

- The reference bag weight is 43 kg for all varieties unless told otherwise (to be confirmed — see Open Questions).

- The business is single-location for V1 (no multi-branch requirement yet).

- English or a simply-worded interface is acceptable for V1; full localization (e.g. Telugu UI) is not required initially.

## 9.2 Constraints

- Solo developer, part-time (student) — timeline and scope must respect this.

- No/minimal budget — stack must run on free/low-cost tiers (Vercel + Supabase/Neon/Railway free tiers).

- Must not disrupt the owner's actual daily operations during rollout — paper fallback should remain available during transition.

# 10. Risks & Mitigations

| **Risk** | **Impact** | **Mitigation** |
| --- | --- | --- |
| Owner doesn't adopt the app and reverts to paper | High — product fails regardless of build quality | Build the highest-pain screens first (Purchases + Money); sit with the owner during first real use; keep entry as fast as the paper patti. |
| Poor village connectivity blocks procurement entry | Medium — core workflow happens in the field | Clear retry/error states in V1; evaluate local draft storage in V2 if this proves painful. |
| Data loss (device lost, app bug, etc.) | High — financial and stock data is irreplaceable | Daily automated backups from day one; no local-only storage of authoritative data. |
| Scope creep toward a full ERP before V1 ships | Medium — delays real-world validation | Hold the line on Section 5.2 Out-of-Scope list; re-validate scope only after V1 is in daily use. |
| Incorrect stock/money numbers erode trust in the app | High — owner reverts to manual tracking to double-check | Enforce FR-1.4 / FR-2.2 (no negative balances or stock) at the database and application layer, not just the UI. |

# 11. Release Plan

Matches the phased build order in the Architecture Document (Section 6.3). Each phase ends with something the owner can actually start using.

| **Phase** | **Scope** | **Owner Can Now…** |
| --- | --- | --- |
| Phase 1 | Auth, app shell, Contacts | Log in and store supplier/customer contacts |
| Phase 2 | Purchases, purchase payments, supplier balances | Record purchases and know what's owed to suppliers |
| Phase 3 | Storage, Stock, Processing, processing outputs | See raw and processed stock by grade |
| Phase 4 | Customers, Sales, sale payments, receivables | Record sales and know what customers owe |
| Phase 5 | Workers, worker payments, Expenses, payables | Track worker payments and mill rent/expenses |
| Phase 6 | Tasks, Calendar, full Dashboard | See today's work and follow-ups in one place |
| Phase 7 | Reports: purchases, sales, stock, profit | Review performance over any period |

Recommendation: after Phase 2, put the app in front of the owner for real purchases even before Sales/Stock are built — this validates the highest-pain area (money tracking) earliest and surfaces UX problems before more is built on top.

# 12. Open Questions

Carried forward from the MVP Design Document, Section 9 — restated here as blockers to confirm before/during the relevant build phase.

| **Question** | **Blocks** | **Owner to confirm** |
| --- | --- | --- |
| Is 43 kg the reference bag weight for every variety, or does it vary? | Phase 2 (Purchases) | Yes |
| How should processing loss/wastage be treated in cost/profit reporting? | Phase 7 (Profit report) | Yes |
| Are daily-wage workers paid per task/trip, or a flat daily rate regardless of work done? | Phase 5 (Workers) | Yes |
| Is mill rent a fixed monthly amount, or does it vary month to month? | Phase 5 (Expenses) | Yes |
| Is the app used primarily on a phone, confirming mobile-first as the right default? | All phases (UI approach) | Yes |

# 13. Appendix — Related Documents

- MVP Design Document — full business workflow, database schema (16 entities), screen-by-screen design, MVP scope, worked example transaction.

- System & Product Architecture Document — layers, module boundaries, data flow diagrams, deployment architecture, non-functional requirements, multi-tenant roadmap.

- This PRD should be read as the bridge between the two: it defines what must be true for V1 to be considered successful, and in what order it gets built.

*End of document — Version 1.0*