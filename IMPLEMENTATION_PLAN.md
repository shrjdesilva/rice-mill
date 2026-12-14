# Rice Mill ERP - Implementation Plan

**Status:** Phase 0 Complete - Ready for Phase 1

**Last Updated:** 2026-12-10

---

## Phase 0: Repository & Requirements Discovery ✅

### Current State
- **Repository:** Greenfield (empty except instructions)
- **Stack:** None existing - will implement recommended stack
- **Database:** None existing - will design from requirements
- **Existing Code:** None
- **Risk Level:** Low (new project)

### Architecture Assessment

**Recommended Stack (Confirmed):**
- **Frontend:** React 18 + TypeScript
- **Backend:** NestJS (Express-based)
- **Database:** MySQL 8
- **Background Processing:** Redis + Bull
- **Mobile:** React Native (Phase 12+)
- **Deployment:** Docker Compose (dev), Docker + K8s (production)
- **API:** REST with Swagger/OpenAPI

**Project Structure:**
```
rice-mill-erp/
├── backend/              (NestJS)
│   ├── src/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── roles/
│   │   ├── permissions/
│   │   ├── farmers/
│   │   ├── procurement/
│   │   ├── inventory/
│   │   ├── production/
│   │   ├── sales/
│   │   ├── finance/
│   │   └── common/
│   ├── database/
│   │   └── migrations/
│   ├── tests/
│   └── Dockerfile
├── frontend/             (React)
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   └── styles/
│   └── Dockerfile
├── mobile/               (React Native - later)
├── docker-compose.yml
├── .env.example
└── docs/
```

---

## Phase 1: ERP Foundation (Starting Now)

### Objectives
Build core infrastructure for multi-tenant, role-based access control:
- Company & Mill Management
- Employee & Designation Management
- Dynamic Role & Permission System
- Approval Engine Foundation
- Audit Framework
- Authentication & Authorization
- Core Database Conventions

### Deliverables

#### 1.1 Backend Setup (NestJS)
- [ ] Initialize NestJS project
- [ ] Database connectivity (TypeORM + MySQL)
- [ ] Authentication module (JWT)
- [ ] Database migrations framework
- [ ] Logging & Error handling
- [ ] API versioning

#### 1.2 Database Schema
- [ ] `companies` table
- [ ] `mills` table
- [ ] `branches` table
- [ ] `warehouses` table
- [ ] `employees` table
- [ ] `departments` table
- [ ] `job_designations` table
- [ ] `users` table (linked to employees)
- [ ] `roles` table (dynamic)
- [ ] `permissions` table
- [ ] `role_permissions` junction table
- [ ] `user_roles` junction table
- [ ] `approval_workflows` table
- [ ] `audit_logs` table
- [ ] `api_audit_trails` table

#### 1.3 Core Modules
- [ ] Authentication (Login, JWT, Session)
- [ ] User Management (CRUD)
- [ ] Company/Mill Management (Multi-tenant setup)
- [ ] Employee Management
- [ ] Department Management
- [ ] Job Designation Management
- [ ] Dynamic Role Builder
- [ ] Permission Engine
- [ ] Approval Engine
- [ ] Audit Service

#### 1.4 Frontend Setup (React)
- [ ] Initialize React + TypeScript
- [ ] Authentication UI (Login, Logout)
- [ ] Dashboard Layout
- [ ] Role-based UI rendering
- [ ] API service layer
- [ ] State management (Redux/Zustand)

#### 1.5 Security & Audit
- [ ] Role-based access control (backend enforced)
- [ ] Audit logging for all actions
- [ ] Approval history tracking
- [ ] Secure password hashing (bcrypt)
- [ ] MFA foundation (optional for Phase 1)

### Phase 1 Gate - Verification Checklist
- [ ] Custom role creation (UI + API)
- [ ] Assign different permissions to employees with same designation
- [ ] Delegated authority with expiry
- [ ] Mill-level access restrictions verified
- [ ] Audit logs record all permission changes
- [ ] API enforces permissions (not frontend only)
- [ ] User login with role-based redirect

---

## Technical Decisions Made

### 1. Database Conventions
- **Timestamps:** All tables use `created_at`, `updated_at` (UTC)
- **IDs:** UUID primary keys (not auto-increment)
- **Status:** Enum fields for state management
- **Soft Delete:** Use `deleted_at` nullable timestamp (preserve audit)
- **Transactions:** Multi-record operations wrapped in transactions

### 2. API Design
- **Versioning:** `/api/v1/` prefix
- **Naming:** RESTful with kebab-case routes
- **Response:** Standard JSON with metadata
- **Errors:** Structured error codes + messages
- **Pagination:** Cursor-based for large datasets

### 3. Permission Model
- **Granular:** Module + Action + Resource Scope
- **Hierarchy:** Role > Permission > Approval Authority
- **Backend Enforcement:** All endpoints validate permissions
- **Audit Trail:** Every permission check logged

### 4. Authentication
- **Method:** JWT with refresh tokens
- **Storage:** HttpOnly cookies (frontend) or localStorage with CSRF
- **Session:** Server-side session tracking for revocation
- **Multi-Mill:** Company ID + Mill ID in JWT claims

---

## Known Decisions Requiring Business Approval

From the instructions, these remain open:

1. **Shop Stock Credit Valuation** - Full/Quality-based/Negotiated (Phase 7)
2. **By-product Ownership** - In customer-owned milling (Phase 4)
3. **Customer Milling Fee Model** - Per kg/Per bag/Fixed/Configurable (Phase 4)
4. **Paddy Quality Deductions** - Exact thresholds (Phase 2)
5. **Weighbridge Model & Protocol** - Specific hardware (Phase 3)
6. **Chart of Accounts** - Local Sri Lankan review required (Phase 8)
7. **Approval Limits** - Per role and transaction type (Phase 8)
8. **Shop Credit Terms** - Overdue days, cash-sale exceptions (Phase 8)
9. **Cost Allocation Method** - For production costing (Phase 7)
10. **Multi vs Single Mill** - First deployment scope (Phase 1)

**Recommendation:** Confirm items #10 before Phase 1 completion.

---

## Risk Assessment

### Low Risk ✅
- Greenfield project (no legacy constraints)
- Clear technical stack
- Modular architecture planned

### Medium Risk ⚠️
- Complex business logic (ownership segregation, production reconciliation)
- Requires careful audit trail design
- Mobile sync complexity (Phase 12+)

### Mitigation
- Build in small phases with gates
- Comprehensive testing at each phase
- Business approval before irreversible changes

---

## Next Steps

1. **Immediate (This Session):**
   - Initialize backend (NestJS)
   - Initialize frontend (React)
   - Create database schema
   - Implement authentication
   - Build permission engine

2. **Gate Verification:**
   - Test custom role creation
   - Test permission assignment to same designation
   - Test delegated authority expiry
   - Verify mill-level access

3. **Follow-up Sessions:**
   - Phase 2: Farmer & Procurement
   - Phase 3: Weighbridge & Transport
   - Phase 4: Inventory & Production
   - ... (continuing through Phase 9)

---

## References
- Main Specification: `instruction (2).md`
- Tech Stack: Recommended in Section 11
- Module Architecture: Section 5
- Database Design: Section 6
- Development Phases: Section 15
