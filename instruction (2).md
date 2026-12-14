# RICE MILL ERP --- AI DEVELOPMENT INSTRUCTIONS

**Document:** `instruction.md`\
**Project:** Rice Mill ERP\
**Purpose:** Authoritative project instructions for the AI coding agent
and development team\
**Business context:** Sri Lanka\
**Status:** Initial master specification --- confirm unresolved business
policies before implementing them

------------------------------------------------------------------------

## 0. How to use this document

This file is the primary instruction document for developing the Rice
Mill ERP.

The AI development agent must:

1.  Read this file fully before inspecting or changing project code.
2.  Treat confirmed business requirements in this file as project
    requirements.
3.  Inspect the existing repository, database, migrations, architecture
    and tests before making changes.
4.  Never assume that this project is part of another ERP or reuse
    another project's database, credentials, deployment or business
    rules.
5.  Identify missing information and present clear recommendations. Do
    not silently invent business policies.
6.  Implement in small, testable phases. Do not attempt to generate the
    entire ERP in one uncontrolled change.
7.  Preserve existing data and working functionality.
8.  Report exactly what was inspected, changed, tested, not tested and
    left pending.

If a requirement is ambiguous, distinguish between: - **Confirmed:**
explicitly agreed by the business owner. - **Recommended:** suggested
design that requires approval where it affects business policy. - **Open
decision:** not yet decided; make it configurable or ask before
implementing irreversible behaviour.

Do not claim that a feature is complete unless its backend, database,
frontend, permissions, tests and relevant documentation are complete.

------------------------------------------------------------------------

# 1. Project vision

Build a reliable, auditable, scalable Rice Mill ERP for Sri Lankan rice
mill operations. It must manage the complete business lifecycle:

**Farmer and shop registration → paddy procurement → weighing →
transport → inventory → milling → quality control → packaging → sales →
delivery → stock rotation and returns → collections → finance and
management reporting.**

The ERP must support both of the following paddy-processing models:

### 1.1 Company-owned paddy processing

-   The company purchases paddy from farmers.
-   The company owns the purchased paddy.
-   The paddy is stored and processed by the mill.
-   Finished rice and by-products become company-owned inventory,
    subject to accounting and approved product ownership rules.
-   The company sells branded and bulk rice.

### 1.2 Customer-owned paddy processing

-   A farmer/customer delivers their own paddy for milling.
-   The farmer/customer remains the owner of the paddy and the resulting
    outputs unless a written contract explicitly states otherwise.
-   The mill records a customer milling/service job.
-   The mill charges a configurable service fee and any agreed
    additional charges.
-   The system records output settlement and delivery to the customer.
-   Customer-owned paddy and outputs must never be treated as
    company-owned inventory or company sales.

### 1.3 Rice sales models

Both must be supported:

-   Branded rice sales.
-   Bulk/unbranded rice sales.

The ERP must not force the business to choose only one model.

------------------------------------------------------------------------

# 2. Confirmed business requirements

## 2.1 Procurement methods

Support both: 1. Mill vehicle/team collects paddy from the farmer's
field. 2. Farmer brings paddy directly to the mill.

Paddy varieties have different purchase prices. Prices must be
configurable and must not be hardcoded.

Potential price factors include: - Paddy variety. - Moisture. - Foreign
material and quality. - Location. - Season or effective date. -
Negotiated price. - Approved deductions or bonuses.

Every purchase must preserve the agreed historical price even if the
current price list changes later.

## 2.2 Farmer management

Create permanent farmer profiles with: - Unique Farmer ID. - Name and
contact details. - Address and farm location. - GPS location where
captured with appropriate consent. - Farm size and crop details. - Paddy
varieties grown. - Expected harvest date and estimated quantity. -
Supporting documents where applicable. - Purchase history. - Payment
history. - Farmer payable balance.

Prevent duplicate farmer records. Provide a controlled merge process for
duplicates; never delete transaction history during a merge.

## 2.3 Weighbridge

Support digital weighbridge integration where the device and protocol
permit, plus authorized manual entry.

Record: - Unique ticket number. - Vehicle registration. - Driver. -
Farmer/customer/supplier. - Related purchase, delivery or transfer. -
Gross weight. - Tare weight. - Net weight. - Date and time. -
Operator. - Device/source. - Reading status and correction history.

Formula:

`Net weight = Gross weight - Tare weight`

A weighbridge ticket must not be silently overwritten after completion.
Corrections require reason, authorization and audit history. Prevent
duplicate weighment submissions and link each ticket to its source
transaction.

## 2.4 Transport

Manage: - Company-owned and external vehicles. - Drivers and
contractors. - Collection trips. - Delivery trips. - Fuel. -
Maintenance. - Driver advances. - Trip expenses. - Transport charges and
cost allocation.

Link each trip to procurement, warehouse transfer, production movement
or delivery as appropriate.

## 2.5 Paddy milling and yield

Use **60% rice recovery only as an initial configurable planning
benchmark**, not as a guaranteed yield or hardcoded rule.

Example: 1,000 kg paddy may have an initial expected rice recovery of
600 kg at a 60% planning rate. Actual output must be recorded and
reconciled.

Record separate outputs: - Whole rice. - Broken rice. - Bran. - Husk. -
Moisture loss. - Other process loss. - Unexplained variance.

Broken rice is a saleable output where quality permits; it must not
automatically be classified as waste.

Track process stages such as: - Receiving. - Cleaning. - Drying. -
Dehusking. - Milling. - Polishing. - Grading. - Packing.

Record production batch, input weight, variety, source, ownership,
moisture, machine, operator, production date, output weights, quality
results and cost.

All input/output variances must be visible. Unexplained variance must
trigger review and approval.

## 2.6 Shop registration

Every shop must be registered before normal orders, deliveries, returns,
credit or payment transactions are created.

Maintain: - Permanent unique Shop ID. - Shop name. - Owner/contact
person. - Mobile and address. - District/area/territory. - GPS location
where appropriate. - Shop category. - Assigned representative. - Price
category. - Credit terms and approved credit limit. - Credit expiry and
status. - Visit frequency. - Supporting documents where relevant.

A representative may submit a registration, but duplicate checks,
verification and approval must follow configured authority.

## 2.7 Field sales and shop visits

Field representatives need mobile-first access to: - Assigned shops. -
Shop profiles and permitted history. - Visit schedules. - Physical stock
counts. - Orders. - Return/rotation requests. - Collection records. -
Delivery status. - Follow-up tasks.

Visit frequency must be configurable per shop. Examples include every
two weeks, one month, two months or a custom interval. These are
examples, not fixed universal rules.

Support offline order/visit capture with safe synchronization, conflict
handling and duplicate prevention. Do not assume that ERP-calculated
shop stock is physically correct: capture actual stock counts during
visits.

## 2.8 Shop stock rotation

The business model includes collecting eligible old stock from shops and
supplying fresh rice.

Example: - Previously supplied: 200 kg. - Physical old stock collected:
50 kg. - Fresh supply: 200 kg. - Net additional physical shop stock: 150
kg, assuming compatible product and measurement.

The example is illustrative. The system must preserve separate
records: - Original gross sales invoice. - Return authorization. -
Actual collected return. - Quality inspection. - Approved credit note. -
Fresh sales order and invoice. - Payment allocation.

Do not hide a sale and return by recording only a net quantity or net
invoice.

Old stock must enter a separate quarantine/inspection location. It must
not automatically become saleable inventory. Quality disposition options
should include: - Approved for suitable reuse/resale. - Downgraded. -
Reprocessed. - Rejected. - Disposed.

Prevent returns beyond eligible original delivered quantities after
accounting for previous approved returns.

Return valuation is **not yet finalized**. Build a configurable policy
supporting full credit, quality-based credit or management-approved
negotiated credit. Obtain business approval for the selected policy
before enabling automatic credit posting.

## 2.9 Bill-to-bill payments

Every shop invoice must have its own outstanding balance and payment
allocation.

Support: - Full and partial payments. - One receipt allocated to
multiple invoices. - Manual allocation. - Configurable allocation
methods. - Cash. - Cheque. - Bank transfer. - Online payment. - Mixed
tender. - Customer advances. - Unallocated receipts. - Payment
reversal. - Bounced cheque handling.

Example: - INV-001: Rs.48,000. - INV-002: Rs.36,000. - INV-003:
Rs.60,000. - Collection: Rs.50,000. - Allocation: Rs.48,000 to INV-001
and Rs.2,000 to INV-002. - Remaining total outstanding: Rs.94,000.

A bounced/reversed cheque must reverse its allocation and restore the
correct invoice outstanding. Never delete a completed receipt or
silently edit posted allocations.

Field representatives may record collections if authorized, but cash
handover, reconciliation and posting must be controlled separately.

## 2.10 Shop credit controls

Each shop credit profile must support: - Approved credit limit. -
Effective/start date. - Expiry date. - Payment terms. - Maximum overdue
days. - Credit status. - Temporary limit changes. - Risk review history.

Calculate credit exposure from posted invoices, approved credit notes
and allocated payments. Unapproved return requests must not reduce
exposure.

When a new credit order exceeds the limit, has expired credit or
violates overdue rules: - Suspend the credit order. - Show the reason
and amount exceeded. - Route an approval request. - Allow authorized
management to approve, partially approve, temporarily increase limit,
extend validity, reject or suspend. - Require reason, validity and audit
history. - Do not allow the requesting representative to approve their
own exception.

Where policy permits, cash sales may continue while credit is suspended.

------------------------------------------------------------------------

# 3. Organization and employee structure

## 3.1 Main management authority

The **AGM (Assistant General Manager) is the main overall management
authority of the rice mill**.

The **Accountant -- Head Office is a separate position** responsible for
the accounts department. The Accountant is not the AGM.

The AGM's management scope may cover finance, procurement, production,
inventory, sales, transport and administration. This does not
automatically grant unrestricted technical administration or every
financial posting permission. Approval authority must be explicitly
configured.

## 3.2 Initial positions supplied by management

Create these initial job designations:

1.  AGM.
2.  Accountant -- Head Office.
3.  Accountant Executive.
4.  Sales Manager.
5.  Sales Executive.
6.  Mill Operations Manager.
7.  Mill Manager.
8.  Admin.
9.  Production Supervisor.
10. Store Keeper.
11. Drivers.
12. Cook.
13. Labourers.
14. Boiler Operator.

These are initial designations only. Do not treat this list as a
complete or permanent list.

## 3.3 Additional recommended designations

Make the following available as suggested positions, but do not assume
every business must employ them:

### Management and audit

-   General Manager.
-   Operations Executive.
-   Internal Auditor.

### Finance

-   Finance Manager.
-   Senior Accountant.
-   Cashier.
-   Accounts Receivable Officer.
-   Accounts Payable Officer.
-   Payroll Officer.

### Procurement and farmer relations

-   Procurement Manager.
-   Procurement Supervisor.
-   Paddy Purchasing Officer.
-   Farmer Relations Officer.
-   Procurement Agent.

### Weighbridge

-   Weighbridge Supervisor.
-   Weighbridge Operator.

### Quality and laboratory

-   Quality Control Manager.
-   Quality Inspector.
-   Laboratory Technician.

### Production

-   Production Manager.
-   Machine Operator.
-   Milling Operator.
-   Packing Supervisor.
-   Packing Operator.

### Warehouse and dispatch

-   Warehouse Manager.
-   Assistant Store Keeper.
-   Inventory Controller.
-   Dispatch Officer.

### Sales and credit

-   Area Sales Manager.
-   Sales Representative.
-   Shop Registration Officer.
-   Credit Controller.

### Transport and maintenance

-   Transport Manager.
-   Fleet Supervisor.
-   Delivery Coordinator.
-   Maintenance Manager.
-   Mechanical Technician.
-   Electrical Technician.

### HR, safety and IT

-   HR Manager.
-   HR Executive.
-   Attendance Officer.
-   Safety Officer.
-   Boiler Supervisor.
-   Environmental Officer.
-   System Administrator.
-   IT Support Officer.
-   Database Administrator.
-   Security Supervisor.
-   Security Guard.

These suggested roles must be editable, disableable and removable from
future selection lists when unused, without deleting employee or audit
history.

------------------------------------------------------------------------

# 4. Dynamic employee, designation, role and permission engine

This is a foundational requirement. **Never hardcode the ERP to a fixed
list of roles or job titles.**

Keep these concepts separate:

1.  Employee: the real person.
2.  Department: the organizational unit.
3.  Job designation: the person's business title.
4.  System role: a reusable bundle of permissions.
5.  Permission: an individual allowed action.
6.  Approval authority: amount, quantity, scope and workflow limits.
7.  Reporting relationship: who supervises whom.
8.  Data scope: company, mill, branch, warehouse, territory or assigned
    records.

An employee may have more than one authorized system role. Multiple
employees may share a designation but have different permissions.

## 4.1 Dynamic role builder

Authorized users must be able to: - Create, edit, copy and deactivate
roles. - Assign granular permissions. - Assign approval limits and
scope. - Assign multiple users. - Set temporary roles and expiry
dates. - Delegate authority for a defined period. - Review role and
permission history.

Creating a job designation must not automatically grant system access.

## 4.2 Permission actions

Support, at minimum: - View. - Create. - Edit. - Delete eligible
drafts. - Submit. - Verify. - Approve. - Reject. - Post. - Reverse. -
Export. - Configure.

Permissions must be enforceable on backend APIs, not only hidden in the
frontend.

Support permissions by module, action and record/data scope. Apply
least-privilege defaults.

## 4.3 Approval engine

Support: - Sequential approval. - Parallel approval. - Amount-based
thresholds. - Quantity-based thresholds. - Department and mill-based
routing. - Temporary delegation. - Escalation. - Rejection and
resubmission. - Approval expiry. - Full approval history.

A user must not approve their own restricted exception.

## 4.4 Example segregation of duties

-   Sales Executive creates orders but cannot approve their own credit
    exception.
-   Accountant Executive prepares accounting entries and payment
    requests; posting/payment approval follows configured finance
    authority.
-   Store Keeper records receipts and issues but cannot approve their
    own stock adjustment.
-   Production Supervisor records output; an authorized manager reviews
    material variances.
-   Driver sees assigned trips and delivery tasks only.
-   Labourer and Cook receive only the operational access they need.
-   Boiler Operator records operating and safety logs, not financial
    transactions.
-   Admin may manage employee records and user provisioning if
    authorized, but must not automatically receive finance approval.
-   AGM has overall management visibility and configured approval
    authority, not an unrestricted technical superuser account.

------------------------------------------------------------------------

# 5. Recommended module architecture

Build a modular monolith initially, with clean domain boundaries and a
shared identity, audit, approval and accounting foundation. Avoid
unnecessary microservices at the start.

Recommended modules:

1.  Company and Mill Management.
2.  Employee and HR Management.
3.  Farmer and Farm Management.
4.  Paddy Procurement.
5.  Paddy Variety and Price Management.
6.  Weighbridge.
7.  Transport and Fleet.
8.  Paddy Warehouse and Inventory.
9.  Milling Production.
10. Quality Control.
11. Finished Rice Inventory.
12. Product and Brand Management.
13. Packaging.
14. Shop and Customer Management.
15. Field Sales and Visit Management.
16. Sales Quotations and Orders.
17. Delivery and Distribution.
18. Shop Stock Rotation.
19. Returns and Credit Notes.
20. Customer Credit Management.
21. Collections and Bill-to-Bill Payments.
22. Supplier and General Procurement.
23. Finance and Accounting.
24. Machine Maintenance.
25. Reports and Analytics.
26. Security, Audit and Approval Management.

Each module should provide appropriate dashboard, list, detail,
create/edit, approval queue and reports. Do not create meaningless
screens just to increase screen count.

------------------------------------------------------------------------

# 6. Core data and inventory architecture

## 6.1 Multi-company and multi-mill readiness

Design for: - Multiple companies in the future. - Multiple mills under a
company. - Multiple branches and warehouses. - Central company
reporting. - Mill-level operations and reporting. - Controlled
inter-mill transfers. - Strict company data isolation.

Do not assume multiple independent companies are already operating.
Build the capability without overcomplicating the first deployment.

## 6.2 Ownership-aware inventory

Every inventory lot and movement must identify its owner.

Required ownership categories: - Company-owned paddy. - Customer-owned
paddy. - Company-owned finished rice. - Customer-owned finished rice. -
Company-owned by-products. - Customer-owned by-products. - Packaging
materials. - Quarantine stock. - Rejected stock.

Ownership must be structured data, not free-text notes.

Never combine company and customer stock into one available-to-sell
quantity.

## 6.3 Stock ledger

Every stock movement must record: - Item and SKU. - Lot/batch. -
Ownership and owner reference. - Quantity and unit. - Source location. -
Destination location. - Source transaction. - Movement type. - User and
timestamp. - Approval where required.

Use an immutable movement ledger. Corrections must use reversal and
replacement transactions. Prevent negative stock by default; any
exception must be explicitly authorized and audited.

## 6.4 Traceability

Support traceability: - Farmer/purchase → paddy lot → production batch →
rice lot → packaging batch → warehouse → sales invoice →
shop/delivery. - Customer-owned paddy → customer milling job → output
lots → customer settlement and handover. - Returned shop stock →
original eligible delivery/batch → return inspection → final
disposition.

------------------------------------------------------------------------

# 7. Production and costing

Each production batch must include: - Unique batch ID. - Mill and
warehouse. - Ownership. - Paddy source and purchase/job reference. -
Farmer/customer where applicable. - Variety and grade. - Input quantity
and unit. - Moisture and quality. - Process stages. - Machine and
operator. - Labour and operating time where captured. - Fuel,
electricity and consumables where captured. - Actual output
quantities. - By-products. - Loss and variance. - QC status. - Cost
allocation.

Use configurable recovery benchmarks, initially 60% as a planning
reference. Record actual outputs and never force output to equal a
benchmark.

Reconcile:

`Input quantity = total recorded outputs + recorded process losses + unexplained variance`

The system must show unexplained variance separately and route it for
investigation. Do not automatically label unexplained variance as normal
loss.

Costing should account for: - Paddy purchase cost. - Direct transport
and procurement costs. - Labour. - Fuel and energy. - Machine
overhead. - Packaging. - Other configurable production costs. -
By-product credits or allocation policy.

Cost allocation methods must be documented and configurable with Finance
approval. Do not invent a single mandatory allocation method without
business approval.

------------------------------------------------------------------------

# 8. Sales, shops and distribution

## 8.1 Product and pricing

Support: - Paddy varieties. - Rice varieties. - Grades and quality
classes. - Brands. - Bulk/unbranded SKUs. - Bag sizes and loose-weight
sales where permitted. - Wholesale, retail and distributor price
lists. - Effective dates. - Discount and price approval limits. -
Barcodes and batch labels.

Historical invoices must retain their original prices.

## 8.2 Shop lifecycle

Recommended lifecycle:
`Draft → Submitted → Verification → Approved → Active → Suspended/Inactive`

Maintain permanent Shop ID and duplicate detection. A change of
representative must not create a new shop.

## 8.3 Order lifecycle

Recommended lifecycle:
`Draft → Submitted → Credit/Price/Stock Checks → Approval (if needed) → Released → Picking → Dispatched → Delivered → Invoiced → Closed`

Support partial delivery, short delivery, rejected delivery and
cancellation with appropriate reversal/adjustment records.

## 8.4 Visit planning

Calculate next visit based on each shop's configured interval. Provide
due, overdue and completed visits. Do not infer shop stock without a
physical count or an explicitly recorded shop stock report.

------------------------------------------------------------------------

# 9. Returns and stock rotation controls

The return process must be independent from new sales.

Recommended lifecycle:
`Return Request → Authorization → Collection → Quarantine Receipt → Quality Inspection → Disposition → Credit Approval → Credit Note Posted`

Do not issue an automatic financial credit merely because a
representative requests a return.

The system must record: - Shop. - Original invoice/delivery. - Original
batch if known. - Eligible original quantity. - Previous returns. -
Quantity physically collected. - Variety and grade. - Condition and
inspection. - Approved valuation. - Credit note. - Quarantine
location. - Final disposition.

Return policy remains configurable pending management decision.

------------------------------------------------------------------------

# 10. Credit and finance

## 10.1 Credit exposure

Calculate exposure from posted receivables, approved credits and
allocated payments. Show: - Credit limit. - Current outstanding. -
Available credit. - Over-limit amount. - Overdue invoices. - Expiry. -
Suspended/active status. - Pending exception requests.

Credit suspension must not automatically block cash transactions unless
policy requires it.

## 10.2 Accounting

Implement proper double-entry accounting and source-document
traceability.

Include: - Chart of Accounts. - General Ledger. - Accounts Receivable. -
Accounts Payable. - Farmer Payables. - Cash and Bank. - Inventory
Accounting. - Production Costing. - Cost of Goods Sold. - By-product
accounting. - Fixed Assets and Depreciation. - Tax configuration. -
Financial Statements. - Bank Reconciliation. - Financial period closing.

Customer milling service revenue must be separated from company-owned
rice sales.

Sri Lankan tax settings must be configurable and reviewed against
applicable current requirements by a qualified local accounting/tax
professional. Do not hardcode tax rates.

## 10.3 Payment controls

Use unique receipt numbers, invoice allocations and audit trails.
Completed receipts must not be deleted. Use reversal entries for errors
and bounced cheques.

Separate: - Collection recording. - Cash handover. - Reconciliation. -
Posting. - Payment approval.

------------------------------------------------------------------------

# 11. Technology and engineering standards

Recommended stack for a new implementation, subject to repository
inspection:

-   Web frontend: React + TypeScript.
-   Backend: NestJS.
-   Database: MySQL 8.
-   Background processing: Redis and worker.
-   Mobile application: React Native.
-   Offline mobile storage: SQLite.
-   API: REST with OpenAPI/Swagger documentation.
-   Deployment: Docker.

If an existing repository already has a stable, approved stack, inspect
it and propose changes before replacing technology.

Engineering requirements: - Modular architecture. - Strong TypeScript
types. - Server-side validation. - Database foreign keys and appropriate
indexes. - Decimal types for weights and monetary values; never use
binary floating-point for money. - Database transactions for
multi-record stock/finance operations. - Idempotency for mobile sync and
external integrations. - Pagination and filtering for large lists. -
Structured logging and error handling. - API versioning where needed. -
Automated tests. - Secure configuration and secrets management. -
Consistent timezone handling; use Sri Lanka business timezone for
business-facing dates/times while storing timestamps consistently. -
Clear units of measure and conversion rules.

Do not store passwords, API secrets or credentials in source code.

------------------------------------------------------------------------

# 12. Mobile, offline and integrations

## 12.1 Field mobile app

Support: - Assigned shops. - Visit schedule. - Shop registration
submission. - Physical stock count. - Orders. - Return requests. -
Collection recording where authorized. - Delivery status where
assigned. - Offline capture and synchronization.

Resolve offline conflicts explicitly. Never silently duplicate orders,
payments or returns.

## 12.2 Weighbridge integration

Inspect actual device model and communication protocol before
implementing a driver. Do not pretend a generic connection is compatible
with every scale.

Support device integration, authorized manual entry, connection status,
reading logs and correction workflow.

## 12.3 Printing and scanning

Prepare for: - Weighbridge ticket printing. - Warehouse labels. - Batch
labels. - Bag barcodes. - Delivery notes. - Invoices and receipts. -
Barcode scanners.

------------------------------------------------------------------------

# 13. Security, audit, backup and operations

Implement: - Authentication and session management. - Role-based access
control. - Least-privilege permissions. - Privileged-user MFA. - Backend
authorization on every protected operation. - Audit history. - Approval
history. - Secure file uploads. - Input validation. - Rate limiting and
security headers as appropriate. - Database backup and tested
restoration. - Monitoring and error tracking. - Integration logs. -
Disaster recovery documentation.

Audit records should capture actor, action, record, timestamp, reason,
old/new values where appropriate, source device/session and approval
reference.

Never expose sensitive financial, employee or customer data outside the
user's permitted scope.

------------------------------------------------------------------------

# 14. Reports and dashboards

Provide role-appropriate dashboards and filters.

### AGM

-   Overall mill performance.
-   Paddy purchases and farmer liabilities.
-   Production and yield.
-   Inventory value and stock exceptions.
-   Sales and gross margin.
-   Shop receivables and overdue balances.
-   Cash/bank position.
-   Pending approvals and operational alerts.

### Accountant -- Head Office

-   General ledger.
-   Trial balance.
-   Receivables/payables.
-   Farmer balances.
-   Payment reconciliation.
-   Cash and bank.
-   Tax reports.
-   Financial statements.

### Sales Manager

-   Territory and representative sales.
-   Active shops.
-   Orders and deliveries.
-   Shop visits due/overdue.
-   Returns and stock rotation.
-   Credit exposure and collections.

### Mill Operations Manager / Mill Manager

-   Production plan and status.
-   Input/output reconciliation.
-   Yield and variance.
-   Machine downtime.
-   Labour and shift summaries.
-   Paddy and finished goods stock.

### Store Keeper

-   Receipts, issues and transfers.
-   Stock by item, batch, owner and location.
-   Reorder alerts.
-   Quarantine and rejected stock.
-   Stock counts and pending approvals.

### Additional reports

-   Daily paddy procurement.
-   Variety-wise buying prices.
-   Weighbridge readings.
-   Transport costs.
-   Farmer settlements.
-   Production yield.
-   Whole/broken rice and by-products.
-   Cost per kg.
-   Brand-wise and bulk sales.
-   Shop-wise sales and returns.
-   Invoice aging.
-   Bill-to-bill allocations.
-   Credit limit exceptions.
-   Batch traceability.
-   Mill-wise and consolidated performance.

------------------------------------------------------------------------

# 15. Development phases and gates

Do not implement everything at once.

## Phase 0 --- Repository and requirements discovery

-   Inspect project repository and current stack.
-   Inspect existing database and migrations.
-   Identify current features, incomplete areas and technical risks.
-   Confirm project ownership, environments and deployment assumptions.
-   Produce architecture assessment and implementation plan.
-   Do not perform destructive changes.

**Gate:** Management approves architecture and phase plan.

## Phase 1 --- ERP foundation

Build: - Company, mill, branch and warehouse structure. - Employee
records. - Departments and job designations. - Dynamic role and
permission builder. - Approval engine foundation. - Audit framework. -
Core database conventions. - Authentication and access scope.

**Gate:** Verify custom role creation, different permissions for
employees with the same designation, delegated authority expiry and
mill-level access restrictions.

## Phase 2 --- Farmer and procurement

Build: - Farmer/farm management. - Paddy varieties. - Configurable
pricing. - Field and mill-gate purchase. - Purchase approvals. - Farmer
payable ledger.

**Gate:** Test both procurement methods and historical price protection.

## Phase 3 --- Weighbridge and transport

Build device abstraction, weighbridge tickets, manual controls, vehicle,
driver, trip and transport cost records.

**Gate:** Test gross/tare/net, corrections, duplicate prevention and
trip reconciliation.

## Phase 4 --- Inventory and production

Build ownership-aware paddy inventory, customer milling jobs, company
production batches, outputs, by-products and process variance.

**Gate:** Prove company and customer ownership cannot be mixed.
Reconcile actual production.

## Phase 5 --- Quality, finished goods and packaging

Build quality inspection, disposition, finished rice lots, brands, bulk
SKUs, packaging and barcode/label workflows.

**Gate:** Prove batch traceability and quarantine control.

## Phase 6 --- Shops and sales

Build shop registration, field sales, visit schedule, quotations,
orders, price controls and delivery.

**Gate:** Test shop duplicate prevention, offline sync and order
approval.

## Phase 7 --- Rotation and returns

Build return authorization, collection, quarantine, inspection,
disposition, valuation and credit notes.

**Gate:** Prove original invoices remain unchanged and returns cannot
exceed eligible delivered quantity.

## Phase 8 --- Credit, collections and finance

Build credit profiles, suspensions, exceptions, receipts, invoice
allocation, cheques, double-entry accounting and reconciliation.

**Gate:** Test partial/multiple invoice allocations, bounced cheques,
credit exposure and balanced journals.

## Phase 9 --- Hardening and production release

-   Security review.
-   Performance testing.
-   Backup and restore test.
-   User acceptance testing.
-   Training and documentation.
-   Deployment and monitoring.
-   Known limitations and release sign-off.

**Gate:** No critical security, inventory or financial reconciliation
defects.

------------------------------------------------------------------------

# 16. Mandatory testing scenarios

At minimum, automate and/or document tests for:

1.  Field paddy purchase.
2.  Mill-gate paddy purchase.
3.  Gross/tare/net calculations.
4.  Historical purchase price protection.
5.  Company-owned paddy processing.
6.  Customer-owned paddy processing.
7.  Contractual by-product ownership settlement.
8.  Production output reconciliation.
9.  Whole rice and broken rice inventory.
10. Branded rice sale.
11. Bulk rice sale.
12. Shop registration and duplicate detection.
13. Field order and delivery.
14. Offline synchronization and duplicate prevention.
15. Old stock collection and quarantine.
16. Quality-based return decision.
17. Separate credit note and gross invoice.
18. Credit limit and expiry enforcement.
19. Authorized over-limit exception.
20. Bill-to-bill partial and multi-invoice payment allocation.
21. Bounced cheque reversal.
22. Farmer ledger reconciliation.
23. Shop receivable reconciliation.
24. Multi-mill access restriction.
25. Employee role change and access revocation.
26. Temporary delegated approval expiry.
27. Audit history.
28. Backup restoration and ledger reconciliation.

------------------------------------------------------------------------

# 17. Mandatory AI coding-agent workflow

For every task:

### Before coding

1.  Read this instruction file.
2.  Inspect relevant source code and tests.
3.  Identify the actual implementation state.
4.  Identify dependencies and affected modules.
5.  Explain the planned change and risks.
6.  Check whether database migration or data backfill is required.

### During coding

1.  Make small, logically grouped changes.
2.  Follow existing project conventions unless they are demonstrably
    unsafe.
3.  Keep business rules in appropriate backend/domain services.
4.  Enforce permissions on the server.
5.  Use transactions for stock and financial operations.
6.  Add tests with the implementation.
7.  Avoid duplicate or parallel implementations of existing
    functionality.
8.  Do not use fake data as real production data.
9.  Do not silently change approved business policies.
10. Do not remove existing features without explicit approval.

### Before declaring complete

1.  Run relevant unit tests.
2.  Run integration tests.
3.  Run type checks and linting where configured.
4.  Run build checks.
5.  Verify migrations on a safe test database.
6.  Review permissions and audit behaviour.
7.  Verify stock and accounting effects.
8.  Report failures honestly.

### Required completion report

For each task provide: - Objective. - Files inspected. - Files
changed. - Database changes. - APIs added/changed. - Screens
added/changed. - Permissions and approval rules. - Tests executed and
exact results. - Known issues. - Risks. - Pending decisions. -
Recommended next task.

Never report tests as passing if they were not run. Never claim
deployment or backup success without evidence.

------------------------------------------------------------------------

# 18. Database and release safety rules

-   Never drop, truncate or overwrite production tables without explicit
    authorization.
-   Never execute destructive migrations as an assumed part of
    implementation.
-   Take and verify a backup before production schema changes.
-   Provide rollback or recovery plans for migrations.
-   Do not change historical financial documents in place.
-   Use reversal and replacement documents.
-   Keep stock movement and financial posting history traceable.
-   Do not run unreviewed bulk data corrections.
-   Keep development, test and production environments separate.
-   Do not expose production secrets in logs or reports.

------------------------------------------------------------------------

# 19. Open business decisions --- do not silently assume

The following policies require management confirmation before they are
made automatic:

1.  Old shop stock credit valuation: full value, quality-based or
    negotiated/manager-approved.
2.  Ownership of bran, husk and broken rice in customer-owned milling
    contracts.
3.  Customer-owned milling service fee calculation: per kg, per bag,
    fixed job charge or configurable combinations.
4.  Exact paddy quality deduction tables and thresholds.
5.  Actual weighbridge make/model and integration protocol.
6.  Final chart of accounts and tax configuration reviewed for Sri
    Lanka.
7.  Specific approval limits for AGM, department managers and finance
    roles.
8.  Shop credit terms, overdue rules and cash-sale exception policy.
9.  Production cost allocation method.
10. Whether the first deployment operates one mill or multiple mills.

Use configuration and approval workflows where practical. Ask management
before setting a policy that could cause financial loss, ownership
disputes or irreversible data changes.

------------------------------------------------------------------------

# 20. Final definition of success

The Rice Mill ERP is successful only when it can reliably answer:

-   Which farmer supplied this paddy?
-   What variety, quality, weight and price were recorded?
-   Which mill and warehouse received it?
-   Who owns this inventory?
-   Which production batch processed it?
-   What whole rice, broken rice, bran and husk were produced?
-   What losses and variances occurred?
-   Which finished rice batch was packed and dispatched?
-   Which shop received it?
-   What old stock was collected and what happened to it?
-   Which invoice is outstanding?
-   Which receipt paid which invoice?
-   Who approved each exception?
-   What is the actual cost and profitability by batch, product, shop
    and mill?

Prioritize **ownership correctness, weighing accuracy, stock
traceability, production reconciliation, financial integrity, security
and auditability** over decorative dashboards.

Build a dependable operational ERP, not merely a collection of screens.
