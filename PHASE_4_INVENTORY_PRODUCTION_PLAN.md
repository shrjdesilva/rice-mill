# 🎯 Phase 4 - Inventory & Production Implementation Plan

## 📋 Overview

**Phase 4** implements the **ownership-aware inventory and production batch system** - the foundation for all supply chain operations in the Rice Mill ERP.

**Status:** 🔴 Blocked - Backend not running (requires MySQL database setup)

**Scope:** Paddy inventory, production batches, ownership tracking, stock ledger, production costing

---

## ✅ Phase 4 Implementation Checklist

### Sprint 1: Ownership & Paddy Inventory

#### Database Schema (Backend)
- [ ] Create `Ownership` enum: COMPANY_OWNED, CUSTOMER_OWNED, COMPANY_BY_PRODUCTS, CUSTOMER_BY_PRODUCTS, PACKAGING_MATERIALS, QUARANTINE, REJECTED
- [ ] Create `PaddyLot` entity
  - `id` (UUID, primary key)
  - `lotNumber` (string, unique within mill)
  - `companyId` (FK to Company)
  - `millId` (FK to Mill)
  - `supplierId` (FK to Farmer/Supplier) - nullable for customer-owned
  - `paddy_variety` (FK to PaddyVariety)
  - `ownership` (enum - company/customer)
  - `ownerReference` (string - customer PO, job number)
  - `quantityReceived` (decimal - MT)
  - `moistureContent` (decimal - %)
  - `gradeCode` (string - reference quality standard)
  - `receivedDate` (timestamp)
  - `warehouseId` (FK to Warehouse/Location)
  - `purchaseOrderId` (FK to PO) - optional
  - `status` (enum - ACTIVE, RESERVED, PROCESSING, ISSUED, REJECTED, ARCHIVED)
  - `notes` (text)
  - `createdBy` (FK to User)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)

- [ ] Create `StockMovement` entity (immutable ledger)
  - `id` (UUID)
  - `paddyLotId` (FK to PaddyLot)
  - `movementType` (enum - RECEIPT, ISSUE, TRANSFER, PRODUCTION_INPUT, PROCESS_LOSS, ADJUSTMENT, REVERSAL)
  - `quantity` (decimal)
  - `fromLocation` (string - FK to Warehouse)
  - `toLocation` (string - FK to Warehouse)
  - `sourceTransaction` (string - reference)
  - `approvalRequired` (boolean)
  - `approvedBy` (FK to User) - nullable
  - `approvalDate` (timestamp) - nullable
  - `createdBy` (FK to User)
  - `createdAt` (timestamp)
  - `notes` (text)

- [ ] Create `ProductionBatch` entity
  - `id` (UUID)
  - `batchNumber` (string, unique within mill per month)
  - `companyId` (FK to Company)
  - `millId` (FK to Mill)
  - `warehouseId` (FK to Warehouse)
  - `paddyLotIds` (array of FK to PaddyLot)
  - `processStartDate` (timestamp)
  - `processEndDate` (timestamp) - nullable
  - `machineId` (string) - reference to production equipment
  - `operatorId` (FK to Employee)
  - `status` (enum - PLANNED, IN_PROGRESS, COMPLETED, HELD, CANCELLED)
  - `moistureInput` (decimal)
  - `moistureOutput` (decimal)
  - `estimatedYield` (decimal - 60% default)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)

- [ ] Create `ProductionOutput` entity
  - `id` (UUID)
  - `productionBatchId` (FK to ProductionBatch)
  - `outputType` (enum - WHOLE_RICE, BROKEN_RICE, BRAN, HUSK, OTHER_BYPRODUCT)
  - `quantity` (decimal - MT)
  - `quantityUnit` (string - MT, KG, etc.)
  - `qualityGrade` (string)
  - `moistureContent` (decimal)
  - `recordedBy` (FK to User)
  - `recordedAt` (timestamp)
  - `notes` (text)

- [ ] Create `ProductionVariance` entity
  - `id` (UUID)
  - `productionBatchId` (FK to ProductionBatch)
  - `inputQuantity` (decimal)
  - `expectedOutput` (decimal - based on benchmark)
  - `actualOutput` (decimal)
  - `explainedLoss` (decimal - normal waste)
  - `unexplainedVariance` (decimal)
  - `variancePercentage` (decimal)
  - `status` (enum - PENDING_REVIEW, APPROVED, REJECTED)
  - `investigationNotes` (text)
  - `approvedBy` (FK to User) - nullable
  - `approvalDate` (timestamp) - nullable
  - `createdAt` (timestamp)

- [ ] Create `PaddyVariety` reference entity (if not exists)
  - `id` (UUID)
  - `name` (string)
  - `code` (string)
  - `description` (text)
  - `recoveryBenchmark` (decimal - default 60%)
  - `gradeStandards` (JSON - quality criteria)
  - `active` (boolean)

#### API Endpoints (Backend)

**PaddyLot Controller:**
- `POST /api/paddy-lots` - Create new paddy lot
- `GET /api/paddy-lots` - List lots (with pagination, filters)
- `GET /api/paddy-lots/:id` - Get lot details
- `PUT /api/paddy-lots/:id` - Update lot (admin only)
- `DELETE /api/paddy-lots/:id` - Soft delete
- `GET /api/paddy-lots/by-ownership/:ownership` - Filter by ownership

**StockMovement Controller:**
- `POST /api/stock-movements` - Record movement (creates immutable ledger entry)
- `GET /api/stock-movements/:paddyLotId` - Get ledger for a lot
- `GET /api/stock-current/:paddyLotId` - Calculate current stock

**ProductionBatch Controller:**
- `POST /api/production-batches` - Create batch
- `GET /api/production-batches` - List batches
- `GET /api/production-batches/:id` - Get details
- `PUT /api/production-batches/:id/status` - Update batch status
- `POST /api/production-batches/:id/outputs` - Record outputs
- `GET /api/production-batches/:id/variance` - Calculate variance

#### Services (Backend Business Logic)

**PaddyLotService:**
```typescript
- createLot(data): Creates and validates paddy lot
- getCurrentStock(lotId): Calculates current qty from movements
- filterByOwnership(ownership, companyId): Multi-tenant query
- validateCapacity(millId, quantity): Check warehouse capacity
- archiveLot(id): Soft delete with audit
```

**StockMovementService:**
```typescript
- recordMovement(movement): Creates immutable ledger entry
- preventNegativeStock(lotId, quantity): Validate before issue
- getLedger(lotId): Get all movements
- getMovementHistory(lotId): For audit trail
```

**ProductionService:**
```typescript
- createBatch(batchData): Plan production batch
- recordOutput(batchId, outputs): Record actual production
- calculateVariance(batchId): Reconcile input vs outputs + losses
- detectUnexplainedVariance(variance): Flag for review
- allocateCost(batchId, costs): Production costing
```

#### Frontend - Pages (React)

**PaddyInventoryPage** (`src/pages/PaddyInventoryPage.tsx`)
- List paddy lots with:
  - Lot number, variety, quantity, moisture
  - Ownership indicator (Company/Customer icon)
  - Status badge
  - Current stock (from ledger)
  - Pagination
- Filter options:
  - Ownership (Company/Customer)
  - Status
  - Date range
  - Mill/Warehouse
- Actions:
  - View lot details
  - View ledger/stock movements
  - Issue stock (if authorized)
  - Reserve for production
- Modal:
  - Create new paddy lot
  - Upload to warehouse

**ProductionBatchPage** (`src/pages/ProductionBatchPage.tsx`)
- List production batches with:
  - Batch number, mill, start date
  - Status indicator
  - Input quantity, estimated output
  - Progress bar
  - Variance indicator
- Filter options:
  - Status (Planned/In Progress/Completed)
  - Mill
  - Date range
  - Variance status (Reviewed/Pending)
- Actions:
  - View batch details
  - Record output
  - View variance analysis
  - View production ledger
- Modal:
  - Create new production batch
  - Record production outputs
  - Approve variance

#### Frontend - Components (React)

**StockLedgerTable** (`src/components/StockLedgerTable.tsx`)
- Display immutable movements for a lot
- Columns: Date, Type, Quantity, From→To, Approver, Reference
- Read-only view
- Export to CSV

**ProductionOutputForm** (`src/components/ProductionOutputForm.tsx`)
- Input fields:
  - Output type (Whole/Broken/Bran/Husk)
  - Quantity
  - Quality grade
  - Moisture content
  - Notes
- Validation:
  - Positive quantity
  - Grade in configured list
  - Moisture in valid range

**VarianceAnalysisCard** (`src/components/VarianceAnalysisCard.tsx`)
- Display reconciliation:
  - Input: X MT
  - Expected: Y MT (60% benchmark)
  - Actual whole rice: A MT
  - Actual broken rice: B MT
  - Actual bran: C MT
  - Actual husk: D MT
  - Explained loss: E MT
  - **Unexplained: (X - A - B - C - D - E) MT** ← FLAGGED IF > 0
- Status badge (Approved/Pending/Rejected)

#### Zustand Stores

**paddyLotStore** (`src/stores/paddyLotStore.ts`)
```typescript
state:
  - lots: PaddyLot[]
  - currentLot: PaddyLot | null
  - stockLedger: StockMovement[]
  - loading: boolean
  - error: string | null
  - currentStock: number

actions:
  - fetchLots(page, filters)
  - fetchLotById(id)
  - createLot(data)
  - updateLot(id, data)
  - getStockLedger(lotId)
  - getCurrentStock(lotId)
  - recordMovement(movement)
```

**productionStore** (`src/stores/productionStore.ts`)
```typescript
state:
  - batches: ProductionBatch[]
  - currentBatch: ProductionBatch | null
  - outputs: ProductionOutput[]
  - variance: ProductionVariance | null
  - loading: boolean
  - error: string | null

actions:
  - fetchBatches(page, filters)
  - fetchBatchById(id)
  - createBatch(data)
  - updateBatchStatus(id, status)
  - recordOutputs(batchId, outputs)
  - getVariance(batchId)
  - getProductionLedger(batchId)
```

#### API Integration (`src/services/endpoints.ts`)

```typescript
paddy: {
  list: (page, filters) => `/api/paddy-lots`,
  get: (id) => `/api/paddy-lots/${id}`,
  create: () => `/api/paddy-lots`,
  update: (id) => `/api/paddy-lots/${id}`,
  delete: (id) => `/api/paddy-lots/${id}`,
  byOwnership: (ownership) => `/api/paddy-lots/by-ownership/${ownership}`,
  currentStock: (id) => `/api/stock-current/${id}`,
  ledger: (id) => `/api/stock-movements/${id}`,
}

production: {
  list: (page, filters) => `/api/production-batches`,
  get: (id) => `/api/production-batches/${id}`,
  create: () => `/api/production-batches`,
  updateStatus: (id) => `/api/production-batches/${id}/status`,
  recordOutputs: (id) => `/api/production-batches/${id}/outputs`,
  getVariance: (id) => `/api/production-batches/${id}/variance`,
  ledger: (id) => `/api/production-batches/${id}/ledger`,
}
```

#### Type Definitions (`src/types/index.ts`)

```typescript
// Enums
type Ownership = 'COMPANY_OWNED' | 'CUSTOMER_OWNED' | 'COMPANY_BY_PRODUCTS' | ...
type PaddyLotStatus = 'ACTIVE' | 'RESERVED' | 'PROCESSING' | 'ISSUED' | 'REJECTED' | 'ARCHIVED'
type MovementType = 'RECEIPT' | 'ISSUE' | 'TRANSFER' | 'PRODUCTION_INPUT' | 'PROCESS_LOSS' | 'ADJUSTMENT' | 'REVERSAL'
type OutputType = 'WHOLE_RICE' | 'BROKEN_RICE' | 'BRAN' | 'HUSK' | 'OTHER_BYPRODUCT'
type BatchStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'HELD' | 'CANCELLED'
type VarianceStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'

// Entities
interface PaddyLot {
  id: string
  lotNumber: string
  companyId: string
  millId: string
  supplierId?: string
  paddyVariety: PaddyVariety
  ownership: Ownership
  ownerReference?: string
  quantityReceived: number
  moistureContent: number
  gradeCode: string
  receivedDate: Date
  warehouseId: string
  status: PaddyLotStatus
  notes?: string
  createdAt: Date
  updatedAt: Date
}

interface ProductionBatch {
  id: string
  batchNumber: string
  companyId: string
  millId: string
  warehouseId: string
  paddyLotIds: string[]
  processStartDate: Date
  processEndDate?: Date
  machineId: string
  operatorId: string
  status: BatchStatus
  moistureInput: number
  moistureOutput: number
  estimatedYield: number
  createdAt: Date
  updatedAt: Date
}

interface StockMovement {
  id: string
  paddyLotId: string
  movementType: MovementType
  quantity: number
  fromLocation: string
  toLocation: string
  sourceTransaction?: string
  approvalRequired: boolean
  approvedBy?: string
  approvalDate?: Date
  createdBy: string
  createdAt: Date
  notes?: string
}

interface ProductionOutput {
  id: string
  productionBatchId: string
  outputType: OutputType
  quantity: number
  quantityUnit: string
  qualityGrade: string
  moistureContent: number
  recordedBy: string
  recordedAt: Date
  notes?: string
}

interface ProductionVariance {
  id: string
  productionBatchId: string
  inputQuantity: number
  expectedOutput: number
  actualOutput: number
  explainedLoss: number
  unexplainedVariance: number
  variancePercentage: number
  status: VarianceStatus
  investigationNotes?: string
  approvedBy?: string
  approvalDate?: Date
  createdAt: Date
}
```

#### Navigation Updates

Add to `src/components/Sidebar.tsx`:
```
📦 Inventory & Production
  ├─ Paddy Inventory
  ├─ Stock Movements
  ├─ Production Batches
  └─ Production Analysis
```

Add to `src/App.tsx` routes:
```
/inventory/paddy-lots
/inventory/stock-movements
/inventory/production-batches
/inventory/production-analysis
```

---

## 🔴 CURRENT BLOCKER

**Backend not running** - MySQL database required

**To proceed:**
1. ✅ Frontend dev server running on http://localhost:5173
2. ❌ Backend service not running (port 3000)
3. ❌ MySQL database not running (port 3306)

**Next steps:**
- [ ] Choose database setup option from `DATABASE_SETUP_ALTERNATIVES.md`:
  - Option 1: Restart Docker Desktop (2 min)
  - Option 2: Install MySQL locally (15 min)
  - Option 3: Fix Docker daemon (5 min)
- [ ] Once MySQL is running:
  - Backend will auto-connect and sync TypeORM entities
  - Create migrations for Phase 4 entities
  - Seed reference data (PaddyVariety, etc.)
- [ ] Then begin implementation

**Estimated time for Phase 4:**
- Database schema & migrations: 2 hours
- Backend API implementation: 4 hours
- Backend services & business logic: 3 hours
- Frontend pages & components: 5 hours
- Integration testing: 2 hours
- **Total: ~16 hours** (1-2 days with continuous work)

---

## 🎯 Success Criteria (Gate for Phase 4)

Before moving to Phase 5, verify:

✅ **Ownership Separation**
- Create company-owned paddy lot → Check it cannot be used in customer milling
- Create customer-owned paddy lot → Check it cannot be used in company production
- Run query: `SELECT * FROM paddy_lot WHERE ownership = 'CUSTOMER_OWNED' AND status = 'ISSUED'`

✅ **Stock Ledger Accuracy**
- Receive 100 MT paddy → Issue 50 MT → Transfer 30 MT
- Query current stock → Should show 20 MT
- Verify no movements can show negative intermediate balance
- Delete payment - attempt to issue more than available → Should fail

✅ **Production Reconciliation**
- Create batch: 100 MT input, 60% benchmark = 60 MT expected
- Record outputs: 55 MT whole rice + 3 MT broken rice + 2 MT bran + 0.5 MT husk = 60.5 MT
- Unexplained variance: 100 - 60.5 = 39.5 MT (should be explained as normal loss)
- Record loss: 39 MT documented loss
- Final variance: 0.5 MT (< 1%, approved)

✅ **Multi-tenant Isolation**
- Create lot in Mill A
- Create lot in Mill B
- Login as user restricted to Mill B → Should NOT see Mill A lots
- Run query with `companyId` and `millId` filters

✅ **Audit Trail**
- Record all movements with actor, timestamp, approval
- View history for any lot
- Reversals show original + reversal transaction (not deletion)

---

## 📚 Reference Implementation Notes

### Design Patterns Used
1. **Immutable Ledger Pattern** - StockMovement entries never updated/deleted
2. **Event Sourcing** - Current state derived from movement ledger
3. **Separation of Concerns** - Ownership logic separate from stock math
4. **Defensive Validation** - Prevent negative stock before INSERT
5. **Audit by Default** - Every transaction captured with actor/timestamp
6. **Multi-tenant Design** - Every query filtered by companyId + millId

### Key Business Rules Enforced
- Cannot mix company and customer stock
- Cannot create negative stock without explicit authorization
- Cannot delete historical movements
- Cannot approve own variance
- Cannot issue more than available
- Unexplained variance requires investigation
- All movements require actor, timestamp, source reference

### Database Conventions
- All quantities stored as DECIMAL(12,2) - never float
- All timestamps as UTC TIMESTAMP
- All IDs as UUIDs
- Soft deletes using status enum (not DELETE)
- Immutable ledger - no UPDATE/DELETE on movements
- Foreign keys enforced
- Indexes on: companyId, millId, ownershipId, status, createdAt

---

## 🚀 Ready for Implementation

Once database is running:
1. Create TypeORM entities for all 5 tables
2. Create Flyway migrations
3. Implement NestJS controllers and services
4. Implement React pages, forms, and stores
5. Run integration tests

**Start by fixing the database connection!**
