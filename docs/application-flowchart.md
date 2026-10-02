# Groundnut Business SaaS — Application Flowcharts & Architecture

Authoritative visual architecture and end-to-end operational flowcharts for the Groundnut Business SaaS application, conformed to [docs/confirmed-business-rules.md](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/docs/confirmed-business-rules.md).

> [!TIP]
> An interactive visual HTML application with pan, zoom, tab switching, and color-coded nodes is available at [docs/application-flowchart.html](file:///Users/reddykartheekgangasani/Developer/Personal/Groundnut-Tool/docs/application-flowchart.html). You can open it in any browser (`open docs/application-flowchart.html`).

---

## 1. End-to-End Business Lifecycle Workflow

```mermaid
flowchart TD
  %% SOURCING & PROCUREMENT
  subgraph SOURCING["1. PROCUREMENT & SOURCING INTELLIGENCE"]
    direction TB
    FARMER["Farmer / Trader / Broker<br/>(Unified Contacts Model: Direct Farmer, Broker, Other Trader)"]
    SAMPLE["100g Pod Cracking Sample<br/>Kernel Yield % = (Kernel Wt / Sample Wt) × 100<br/>Stored for Village & Farmer Intelligence"]
    TRIP["Procurement Trip Run<br/>Multi-farmer trip, Vehicle rental, Driver terms,<br/>Loading Hamali workers, Outlay tracking"]
    PURCHASE["Purchase Record & Weighment<br/>Gross - Tare = Actual Net KG (Truth)<br/>Derived: 43 KG Raw Ref Bags"]
    FARMER --> SAMPLE --> TRIP --> PURCHASE
  end

  %% STORAGE & RAW INVENTORY
  subgraph GODOWN_RAW["2. RAW GODOWN STORAGE"]
    STORAGE_RAW["Storage Location (Godown)<br/>StockState: RAW<br/>Tracked by: Variety, Quality, Actual KG, 43kg bags"]
    PURCHASE -->|Stock Created Automatically| STORAGE_RAW
  end

  %% PROCESSING STAGE
  subgraph MILLING["3. PROCESSING & MILLING SEPARATION"]
    MILL_CHOICE{"Select Mill Operation Type"}
    STORAGE_RAW -->|Consume Raw Stock Lot| MILL_CHOICE

    OWN_MILL["OWN MILL<br/>• We own the mill<br/>• Receive Kernels AND Husk<br/>• Creates StockState.HUSK<br/>• Husk can be stocked & sold"]
    RENTED_MILL["MONTHLY RENTED MILL<br/>• Fixed monthly rent expense<br/>• Mill operator KEEPS husk<br/>• Strictly rejects husk output<br/>• Only Kernels received"]
    EXT_MILL["EXTERNAL MILL<br/>• Charged per bag milled<br/>• Mill operator KEEPS husk<br/>• Strictly rejects husk output<br/>• Creates Mill Payable in Contacts"]

    MILL_CHOICE -->|Own Mill| OWN_MILL
    MILL_CHOICE -->|Monthly Rent| RENTED_MILL
    MILL_CHOICE -->|External Job| EXT_MILL
  end

  %% OUTPUTS & GRADING
  subgraph OUTPUTS["4. OUTPUT LOTS & STOCKS"]
    KERNELS["Processed Kernel Stock Lots<br/>• StockState: PROCESSED<br/>• 50 KG Reference Bags<br/>• Independent Variety, Quality & Size Grades"]
    HUSK_STOCK["Husk By-Product Stock<br/>• StockState: HUSK (Own Mill Only)<br/>• Tracked in separate Godown lots"]

    OWN_MILL --> KERNELS
    OWN_MILL --> HUSK_STOCK
    RENTED_MILL --> KERNELS
    EXT_MILL --> KERNELS
  end

  %% SALES & OUTLETS
  subgraph SALES_FLOW["5. B2B SALES & DIGITAL PATTI"]
    SALE_CREATE["B2B Customer Sale Entry<br/>• Processed Sale (50kg ref) OR Raw Sale (43kg ref)<br/>• Multiple quality/size line items<br/>• Applicable Admin selling rate per bag"]
    PATTI["Official Digital Patti Invoice<br/>Net Billable Sale Total<br/>Generates Customer Receivable"]
    STOCK_DEDUCT["Atomic Stock Reduction<br/>Stock quantity never negative"]

    KERNELS --> SALE_CREATE
    STORAGE_RAW -.->|Direct Raw Sale| SALE_CREATE
    HUSK_STOCK -.->|Husk Sale| SALE_CREATE
    SALE_CREATE --> PATTI
    SALE_CREATE --> STOCK_DEDUCT
  end

  %% RETURNS
  subgraph RETURNS_FLOW["6. SALES RETURNS & ADJUSTMENTS"]
    RETURN["Customer Sales Return<br/>• ADMIN manually selects destination godown & grade<br/>• Returned value deducted from Digital Patti<br/>• Reduces Customer Receivable"]
    SALE_CREATE -.->|Customer Return| RETURN
    RETURN -->|Restores to Selected Room| KERNELS
  end

  %% FINANCIALS & SETTLEMENT
  subgraph SETTLEMENT["7. FINANCIAL PAYMENTS & ALLOCATION"]
    direction TB
    CUST_PAY["Customer Payment Collection<br/>• Cash, UPI, Bank Transfer<br/>• Date Mandatory, Ref Optional<br/>• Default: Oldest Outstanding Sale First<br/>• ADMIN Manual Allocation Override"]
    SUPP_PAY["Supplier / Broker Payment<br/>• Default: Oldest Outstanding Purchase First<br/>• ADMIN Manual Allocation Override"]
    EXP_PAY["Operating Payables & Expenses<br/>• Transport, Fuel, Hamali, Mill Rent, Repairs<br/>• Incurred ≠ Paid (Tracks Due Balance)"]

    PATTI --> CUST_PAY
    PURCHASE --> SUPP_PAY
    TRIP --> EXP_PAY
    EXT_MILL --> EXP_PAY
  end

  %% P&L AND INSIGHTS
  subgraph PROFITABILITY["8. REALIZED CASHFLOW VS ACCRUAL P&L"]
    direction TB
    ACCRUAL["Accrual Operating Profit<br/>Total Sales Revenue - Total Purchases - Total Operating Expenses Incurred"]
    CASHFLOW["Cashflow / Realized Profit<br/>Actual Cash Received - Actual Cash Paid to Suppliers & Expense Vendors"]
    VALUATION["Unsold Stock Valuation<br/>Admin current market price ranges (min-max)<br/>Kept separate from realized cash profit"]

    CUST_PAY --> CASHFLOW
    SUPP_PAY --> CASHFLOW
    EXP_PAY --> CASHFLOW
    PATTI --> ACCRUAL
    PURCHASE --> ACCRUAL
    EXP_PAY --> ACCRUAL
  end
```

---

## 2. Stock Inventory & Traceability Lifecycle

```mermaid
flowchart LR
  subgraph SOURCING_ORIGIN["PURCHASE INTAKE"]
    P1["Purchase Record<br/>• Sourcing Village & Farmer<br/>• 100g sample cracking yield %<br/>• Purchase Patti Number"]
    AP["Already-Processed Purchase<br/>• 50kg Ref Bags<br/>• Quality & Size grade recorded"]
  end

  subgraph GODOWN_TRACKING["STORAGE GODOWNS & MOVEMENTS"]
    L1["Godown Room A<br/>Raw Groundnuts (43kg)"]
    L2["Godown Room B<br/>Raw Groundnuts (43kg)"]
    MOV["Stock Movement Ledger<br/>• From Location → To Location<br/>• Quantity KG + Derived Bags<br/>• Preserves Audit History & User"]
    L1 -->|Move Stock| MOV --> L2
  end

  subgraph PROCESSING_STAGE["MILLING & TRANSFORMATION"]
    PR["Processing Run<br/>• Actual Input KG consumed<br/>• Milling date & machine/mill contact"]
    OUT1["Output: Grade A Kernels (50kg)"]
    OUT2["Output: Grade B Kernels (50kg)"]
    OUT3["Output: Husk By-product (50kg)<br/>(Only if Own Mill)"]

    PR --> OUT1
    PR --> OUT2
    PR --> OUT3
  end

  subgraph VALUATION_STAGE["MARKET PRICE VALUATION"]
    MP["Admin Current Market Prices<br/>• Per Quality & Size Grade<br/>• Min & Max Price per Bag"]
    VAL["Unsold Lot Valuation<br/>• Min Valuation – Max Valuation<br/>• Not counted as realized cash"]
    OUT1 --> VAL
    OUT2 --> VAL
    MP -.-> VAL
  end

  subgraph SALES_DISPATCH["SALES & TRACEABILITY CHAIN"]
    SL["Sales Line Item<br/>• Processed or Raw<br/>• Linked to Stock Lot<br/>• Rate per Bag"]
    CUST["Customer Patti & Dispatch<br/>B2B Customer Contact"]
    RET["Sales Return<br/>Admin assigns destination Room"]

    OUT1 --> SL --> CUST
    OUT2 --> SL
    CUST -.->|Return| RET --> L2
  end

  P1 -->|Creates Initial Stock| L1
  AP -->|Enters Directly| OUT1
  L2 -->|Feed into Mill| PR
```

---

## 3. Financial Engine, Operating Payables & Accrual/Cashflow P&L

```mermaid
flowchart TD
  subgraph RECEIVABLES["MONEY TO RECEIVE (CUSTOMER CREDIT)"]
    SALE["Sales Transaction (Digital Patti)<br/>• Billable Amount: ₹ Total<br/>• Unpaid, Partial, or Paid"]
    RECEIVABLE_LEDGER["Customer Receivables Ledger<br/>• Total Outstanding Balance<br/>• Per-transaction balance due"]
    C_PAY["Customer Payment Entry<br/>• Amount, Date, Method: Cash/UPI/Bank<br/>• Allocation: Oldest Outstanding First<br/>• ADMIN Override Allocation Option"]
    C_ADVANCE["Customer Advance / Credit<br/>• Formed by overpayments or sales returns"]

    SALE --> RECEIVABLE_LEDGER
    C_PAY -->|Decreases Outstanding| RECEIVABLE_LEDGER
    RECEIVABLE_LEDGER -->|Excess Payment| C_ADVANCE
  end

  subgraph TRADE_PAYABLES["MONEY TO PAY: TRADE SUPPLIERS"]
    PURCH["Purchase Transaction (Patti)<br/>• Farmer / Trader / Broker Payable"]
    COMM["Broker Commission Payable<br/>• Separate deal rate per bag/amount"]
    SUPP_LEDGER["Supplier Trade Payables Ledger<br/>• Total Due & Per-purchase Due"]
    S_PAY["Supplier Payment Entry<br/>• Allocation: Oldest Outstanding First<br/>• ADMIN Override Allocation Option"]

    PURCH --> SUPP_LEDGER
    COMM --> SUPP_LEDGER
    S_PAY -->|Decreases Due| SUPP_LEDGER
  end

  subgraph OPERATING_PAYABLES["MONEY TO PAY: OPERATING EXPENSES (INCURRED ≠ PAID)"]
    EXP_INC["Expense Incurred<br/>• Transport, Vehicle hire, Fuel, Driver<br/>• Loading Workers (Hamali bags × rate)<br/>• Monthly Mill Rent (Fixed expense)<br/>• External Mill Processing fee"]
    EXP_STATUS["Expense Payment Status<br/>• UNPAID, PARTIAL, PAID<br/>• Amount Incurred vs Amount Paid vs Amount Due"]
    EXP_LEDGER["ExpensePayment Historical Ledger<br/>• Additive payment records with date & mode"]

    EXP_INC --> EXP_STATUS
    EXP_LEDGER -->|Reduces Due| EXP_STATUS
  end

  subgraph WORKER_WAGES["WORKER WAGES & SALARIES"]
    W_DAILY["Daily Workers (Wages / Hamali)<br/>• Per-day rate or Handpicking per-bag"]
    W_MONTH["Monthly Workers<br/>• Fixed monthly salary"]
    W_PAY["Worker Payment Entry<br/>• Wage, Salary, or Advance record"]

    W_DAILY --> W_PAY
    W_MONTH --> W_PAY
  end

  subgraph REPORTING_PL["FINANCIAL REPORTING DUALITY"]
    direction TB
    ACCRUAL_PL["ACCRUAL P&L (True Business Operations)<br/>Net Sales Revenue<br/>− Total Purchases Incurred<br/>− Total Operating Expenses Incurred<br/>= Accrual Operating Net Profit"]
    CASH_FLOW["CASHFLOW / REALIZED PROFIT (Bank & Hand Cash)<br/>Actual Cash Received from Customers<br/>− Actual Cash Paid to Suppliers<br/>− Actual Cash Paid for Expenses & Workers<br/>= Net Realized Cash Profit"]
  end

  RECEIVABLE_LEDGER -.-> ACCRUAL_PL
  SUPP_LEDGER -.-> ACCRUAL_PL
  EXP_STATUS -.-> ACCRUAL_PL

  C_PAY -.-> CASH_FLOW
  S_PAY -.-> CASH_FLOW
  EXP_LEDGER -.-> CASH_FLOW
  W_PAY -.-> CASH_FLOW
```

---

## 4. Full Application Route Map & Server RBAC Matrix

```mermaid
flowchart TD
  subgraph ACTORS["APPLICATION ROLES & ACCESS CONTROL"]
    ADMIN["ADMIN (Full Management Access)<br/>• Father & Business Owner<br/>• Full operational + Dashboards + Reports<br/>• Stock adjustments & manual payment overrides<br/>• User management & settings"]
    DATA_ENTRY["DATA_ENTRY (Operational Access Only)<br/>• Fast creation & editing of Purchases, Sales, Milling<br/>• NO access to Management Dashboard or Reports<br/>• Server-side enforced in Next.js Server Actions"]
  end

  subgraph NEXTJS_APP["NEXT.JS APP ROUTER MODULES"]
    direction TB
    DASH["/ (Dashboard)<br/>KPIs, To Receive, To Pay, Stock Summary, Alerts (ADMIN ONLY)"]
    PURCH_MOD["/purchases<br/>• Purchases list & digital patti creation<br/>• /purchases/trips (Procurement Trips & Cost Analysis)<br/>• /purchases/villages (Village Origin Intelligence)<br/>• /purchases/farmers (Farmer Profile & Cracking Yield)"]
    STOCK_MOD["/stock<br/>• Current Lots, Godown Rooms, Instant tab switching<br/>• /stock?tab=movements (Godown transfers)<br/>• /stock?tab=adjustments (Audit adjustments - ADMIN)<br/>• /stock?tab=prices (Market price setup - ADMIN)<br/>• /stock/[id]/traceability (Authoritative batch audit)"]
    PROC_MOD["/processing<br/>• Milling runs, Input raw lot deduction<br/>• Output grade recording (Kernels 50kg + Husk if Own Mill)"]
    SALES_MOD["/sales<br/>• Sales Patti generation, Stock deduction<br/>• Customer invoices, Sales returns modal"]
    MONEY_MOD["/money<br/>• /money/to-receive (Customer receivables)<br/>• /money/to-pay (Trade payables + Operating payables)<br/>• /money/follow-ups (Promise-to-pay alerts & tasks)"]
    WORKER_MOD["/workers<br/>• Daily Hamali & Monthly worker ledger & payments"]
    REPORT_MOD["/reports<br/>• Multi-dimension filters: Date, Village, Location, Contact<br/>• Trade, Expenses, P&L, Excel/CSV exports (ADMIN ONLY)"]
  end

  subgraph DOMAIN_SERVICES["SERVER ACTIONS & DOMAIN LOGIC"]
    SEC["lib/auth.ts (requireAuth, Session versioning, Role check)"]
    DB_TX["lib/db.ts (Prisma PostgreSQL Transactions)"]
    I18N["lib/i18n (English + Telugu instant localization)"]
  end

  subgraph PRISMA_MODELS["PRISMA POSTGRESQL DATABASE"]
    direction TB
    M_USER["User (Role: ADMIN, DATA_ENTRY)"]
    M_CONTACT["Contact (FARMER, BROKER, TRADER, CUSTOMER, EXTERNAL_MILL)"]
    M_TRIP["ProcurementTrip (Vehicle, Driver, Hamali)"]
    M_PURCH["Purchase + PurchasePayment"]
    M_STOCK["Stock + StockMovement + StockAdjustment + StorageLocation"]
    M_PROC["Processing + ProcessingOutput"]
    M_SALE["Sale + SaleLineItem + SalePayment + SalesReturn"]
    M_EXP["Expense + ExpensePayment"]
    M_WORK["Worker + WorkerPayment"]
  end

  ADMIN --> DASH
  ADMIN --> PURCH_MOD
  ADMIN --> STOCK_MOD
  ADMIN --> PROC_MOD
  ADMIN --> SALES_MOD
  ADMIN --> MONEY_MOD
  ADMIN --> WORKER_MOD
  ADMIN --> REPORT_MOD

  DATA_ENTRY --> PURCH_MOD
  DATA_ENTRY --> STOCK_MOD
  DATA_ENTRY --> PROC_MOD
  DATA_ENTRY --> SALES_MOD
  DATA_ENTRY --> MONEY_MOD
  DATA_ENTRY --> WORKER_MOD

  PURCH_MOD --> SEC --> DB_TX --> PRISMA_MODELS
  STOCK_MOD --> SEC --> DB_TX --> PRISMA_MODELS
  PROC_MOD --> SEC --> DB_TX --> PRISMA_MODELS
  SALES_MOD --> SEC --> DB_TX --> PRISMA_MODELS
  MONEY_MOD --> SEC --> DB_TX --> PRISMA_MODELS
```

---

## 5. Core Rules Summary

| Domain | Rule | Implementation |
|---|---|---|
| **Weight Units** | Actual KG is always the source of truth. Equivalent bags are derived. | Raw Ref: 43 KG/bag. Processed Ref: 50 KG/bag. Configurable by Admin. |
| **Sourcing Intelligence** | Tracks Farmer history, Village history, 100g sample cracking yield % | Stored in `Purchase`, aggregated in `/purchases/farmers` and `/purchases/villages`. |
| **Procurement Trips** | Multi-purchase runs segregate groundnut price from trip expenses | Incurred liabilities flow to Money / To Pay operating payables. |
| **Mill Types** | Own Mill receives kernels + husk. Rented/External mills reject husk. | `MillType.OWN_MILL` creates `StockState.HUSK`. `MONTHLY_RENTED_MILL` & `EXTERNAL_MILL` reject husk. |
| **Sales Returns** | Admin selects destination room and grade. | Deducted from Digital Patti and customer receivable. Excess forms advance credit. |
| **Operating Payables** | Incurring an expense does NOT equal paying it. | `ExpensePayment` additive ledger tracks amount paid and amount due. |
| **Payment Allocation** | Default oldest outstanding invoice first (FIFO). | Admin can override allocation per transaction. |
| **RBAC Security** | Server-side role enforcement. | `ADMIN` has full access; `DATA_ENTRY` has no access to dashboards/reports. |
