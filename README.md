# Rice Mill ERP System

A comprehensive, auditable, scalable Enterprise Resource Planning (ERP) system for Sri Lankan rice mill operations.

**Repository:** Rice Mill ERP
**Status:** Phase 2 - Navigation & UI System (IN PROGRESS)
**Last Updated:** 2026-12-11

---

## 🎯 Project Overview

The Rice Mill ERP manages the complete business lifecycle:
- Farmer and shop registration
- Paddy procurement (field collection and mill-gate)
- Weighing and transport
- Inventory management (company-owned and customer-owned)
- Milling and production
- Quality control
- Packaging and sales
- Distribution and returns
- Collections and finance
- Comprehensive reporting

### Key Features
✅ **Multi-Company Support** - Multiple companies and mills  
✅ **Ownership-Aware Inventory** - Company vs Customer-owned stock separation  
✅ **Dynamic Role-Based Access Control** - Fully configurable, non-hardcoded permissions  
✅ **Approval Workflows** - Sequential, parallel, amount-based approvals  
✅ **Audit Trail** - Immutable logs of all actions  
✅ **Production Reconciliation** - Input/output tracking with variance analysis  
✅ **Bill-to-Bill Payments** - Partial, multi-invoice allocations  
✅ **Mobile Support** - Offline-capable field app (Phase 12+)  
✅ **Sri Lanka Localization** - LKR currency, timezone, compliance  

---

## 🏗️ Architecture

### Technology Stack

| Component | Technology | Version |
|-----------|-----------|---------|
| **Backend** | NestJS | 12.0+ |
| **Frontend** | React | 18+ |
| **Database** | MySQL | 8.0+ |
| **Cache/Queue** | Redis | 7.0+ |
| **Mobile** | React Native | (Phase 12+) |
| **Language** | TypeScript | 6.0+ |
| **API** | REST (OpenAPI/Swagger) | v1 |
| **Deployment** | Docker & Docker Compose | - |
| **Testing** | Vitest | 4.1+ |

### Project Structure

```
rice-mill-erp/
├── backend/                          (NestJS application)
│   ├── src/
│   │   ├── common/                   (Shared code)
│   │   │   ├── entities/             (Base entity with timestamps)
│   │   │   ├── decorators/           (Auth decorators)
│   │   │   ├── guards/               (Authorization guards)
│   │   │   └── interceptors/         (Logging, audit)
│   │   ├── database/
│   │   │   ├── typeorm.config.ts    (Database configuration)
│   │   │   └── migrations/           (Database migrations)
│   │   ├── modules/                  (Feature modules)
│   │   │   ├── company/              (Company, Mill, Branch, Warehouse)
│   │   │   ├── employees/            (Employee, Department, Designation)
│   │   │   ├── roles/                (Dynamic roles & permissions)
│   │   │   ├── permissions/          (Permission management)
│   │   │   ├── audit/                (Audit logs, workflows)
│   │   │   ├── auth/                 (JWT authentication)
│   │   │   ├── farmers/              (Farmer management - Phase 2)
│   │   │   ├── procurement/          (Paddy purchasing - Phase 2)
│   │   │   ├── inventory/            (Stock management - Phase 4)
│   │   │   ├── production/           (Milling & output - Phase 4)
│   │   │   ├── sales/                (Orders & delivery - Phase 6)
│   │   │   ├── finance/              (Accounting - Phase 8)
│   │   │   └── [more...]
│   │   ├── app.module.ts             (Root module)
│   │   └── main.ts                   (Entry point)
│   ├── test/                         (E2E tests)
│   ├── package.json                  (Dependencies)
│   ├── Dockerfile                    (Container build)
│   ├── .env.example                  (Environment template)
│   └── [Configuration files]
│
├── frontend/                         (React application)
│   ├── src/
│   │   ├── components/               (Reusable components)
│   │   ├── pages/                    (Page components)
│   │   ├── services/                 (API client)
│   │   ├── store/                    (State management)
│   │   └── styles/                   (CSS/styling)
│   └── [Configuration files]
│
├── mobile/                           (React Native - Phase 12+)
├── docs/                             (Documentation)
├── docker-compose.yml                (Local development)
├── IMPLEMENTATION_PLAN.md            (Detailed roadmap)
├── PHASE_1_PROGRESS.md              (Phase 1 status)
└── instruction.md                    (Business requirements)
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 24.13+
- **npm** 11.8+
- **Docker & Docker Compose** (for local MySQL & Redis)
- **MySQL 8.0+** (or use Docker)
- **Redis 7.0+** (or use Docker)

### Installation

1. **Clone or navigate to repository:**
   ```bash
   cd "D:\RICE mill"
   ```

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Start services with Docker Compose:**
   ```bash
   cd ..
   docker-compose up -d
   ```

5. **Run database migrations:**
   ```bash
   cd backend
   npm run typeorm migration:run
   ```

6. **Seed initial data:**
   ```bash
   npm run seed
   ```

7. **Start backend (development):**
   ```bash
   npm run start:dev
   ```

8. **Backend is running at:** http://localhost:3000

---

## 🗂️ Database Schema

### Core Entities

**Company Structure:**
- `companies` - Multiple companies support
- `mills` - Manufacturing units
- `branches` - Branch offices
- `warehouses` - Storage locations (Paddy, Finished Goods, Quarantine, etc.)

**Organization:**
- `employees` - Employee records with hire date, termination, status
- `departments` - Organizational departments
- `job_designations` - Job titles (AGM, Sales Manager, Store Keeper, etc.)
- `users` - System access accounts (linked to employees)

**Access Control:**
- `permissions` - Atomic permissions (module:action)
- `roles` - Dynamic roles (many-to-many with permissions)
- `user_roles` - User-role assignments (supports delegation)
- `approval_authorities` - Approval limits and scope per role

**Audit & Compliance:**
- `audit_logs` - Immutable action history with old/new values
- `approval_workflows` - Approval request tracking
- `api_audit_trails` - API call logging

**Future Phases:**
- `farmers` / `farms` - Farmer management
- `paddy_purchases` / `procurement` - Purchasing
- `weighbridge_tickets` - Weighing records
- `stock_ledger` - Inventory movements
- `production_batches` - Milling operations
- `sales_orders` / `invoices` - Customer sales
- `shops` / `customers` - Distribution network
- `finance_*` - Accounting entities

---

## 📡 API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication
JWT Bearer token required for most endpoints:
```
Authorization: Bearer <token>
```

### Core Endpoints

#### Company Management
```
POST   /company/companies                 - Create company
GET    /company/companies                 - List companies
GET    /company/companies/:id             - Get company
PUT    /company/companies/:id             - Update company
POST   /company/mills                     - Create mill
GET    /company/mills/:id                 - Get mill
GET    /company/companies/:id/mills       - List company mills
POST   /company/branches                  - Create branch
POST   /company/warehouses                - Create warehouse
```

#### Role Management
```
POST   /roles                             - Create role
GET    /roles/:id                         - Get role
GET    /roles/company/:companyId          - List company roles
PUT    /roles/:id                         - Update role
POST   /roles/assign-to-user              - Assign role to user
POST   /roles/delegate                    - Delegate role (temporary)
POST   /roles/revoke-delegation/:id       - Revoke delegation
GET    /roles/user/:userId/roles          - Get user's roles
POST   /roles/approval-authority          - Create approval authority
POST   /roles/check-approval              - Check approval capability
```

#### Permission Management
```
GET    /permissions                       - List permissions
GET    /permissions/all                   - Get all permissions
GET    /permissions/:id                   - Get permission
GET    /permissions/module/:module        - Get module permissions
POST   /permissions/seed                  - Seed default permissions
```

**Full API documentation:** Swagger UI at `/api/docs` (after implementation)

---

## 🔧 Development

### Running the Application

**Start all services:**
```bash
docker-compose up -d
```

**Backend development (with hot-reload):**
```bash
cd backend
npm run start:dev
```

**Frontend development:**
```bash
cd frontend
npm start
```

**Database migrations:**
```bash
npm run typeorm migration:generate -- -n MigrationName
npm run typeorm migration:run
npm run typeorm migration:revert
```

### Testing

**Run unit tests:**
```bash
npm test
```

**Run with coverage:**
```bash
npm run test:cov
```

**Run E2E tests:**
```bash
npm run test:e2e
```

### Linting & Formatting

**Lint code:**
```bash
npm run lint
```

**Format code:**
```bash
npm run format
```

**Build for production:**
```bash
npm run build
```

---

## 🔐 Security

### Implemented
✅ UUID primary keys  
✅ Password hashing (bcrypt)  
✅ JWT authentication (bearer tokens)  
✅ Role-based access control (RBAC)  
✅ Audit logging of all actions  
✅ Soft deletes (preserved history)  

### In Progress
🔄 MFA (Multi-Factor Authentication)  
🔄 Rate limiting  
🔄 CORS configuration  
🔄 Helmet security headers  
🔄 API key management  

### Best Practices
- Never store passwords/secrets in code
- Use `.env` for configuration
- Backend authorization on all endpoints (not just frontend)
- Immutable audit logs
- Segregation of duties enforced

---

## 📋 Development Phases

| Phase | Focus | Status | Duration |
|-------|-------|--------|----------|
| **0** | Repository & Discovery | ✅ Done | 1 session |
| **1** | ERP Foundation | 🔄 In Progress | 1-2 sessions |
| **2** | Farmer & Procurement | ⏳ Pending | 1-2 sessions |
| **3** | Weighbridge & Transport | ⏳ Pending | 1-2 sessions |
| **4** | Inventory & Production | ⏳ Pending | 2-3 sessions |
| **5** | Quality & Packaging | ⏳ Pending | 1-2 sessions |
| **6** | Shops & Sales | ⏳ Pending | 2-3 sessions |
| **7** | Rotation & Returns | ⏳ Pending | 1-2 sessions |
| **8** | Credit & Finance | ⏳ Pending | 2-3 sessions |
| **9** | Hardening & Release | ⏳ Pending | 2-3 sessions |

**Phase 1 Gate:** Dynamic role creation, permission assignment, delegation expiry, mill-level access, audit logs

---

## 🧪 Testing Strategy

### Unit Tests
- Service layer business logic
- Permission checks
- Approval calculations
- Data validation

### Integration Tests
- API endpoints
- Database transactions
- Multi-module workflows
- Approval workflows

### E2E Tests (Critical Paths)
1. Field paddy purchase workflow
2. Company-owned production
3. Customer-owned milling service
4. Shop order and rotation
5. Payment allocation and reconciliation
6. Access control enforcement
7. Audit log completeness
8. Multi-mill isolation

---

## 📊 Key Business Logic

### Ownership-Aware Inventory
- Company-owned paddy → Finished goods (company asset)
- Customer-owned paddy → Production service → Returned to customer
- Quarantine stock → Quality inspection → Approved/Rejected/Reprocessed

### Production Reconciliation
```
Input Quantity = Whole Rice + Broken Rice + Bran + Husk + Loss + Variance
Expected (60% recovery) ≠ Actual (must reconcile)
Unexplained Variance → Requires investigation & approval
```

### Bill-to-Bill Payment Allocation
```
INV-001: Rs 48,000
INV-002: Rs 36,000
Payment: Rs 50,000
Allocation: Rs 48,000 to INV-001 + Rs 2,000 to INV-002
```

### Role Delegation
```
Delegate role with expiry date
Status: temporary_delegated
On expiry: automatically inactive
Can be revoked early: revoke_delegation endpoint
```

---

## 🛠️ Troubleshooting

### Database Connection Issues
```bash
# Check MySQL is running
docker ps | grep mysql

# View logs
docker logs rice_mill_db

# Restart services
docker-compose restart
```

### npm Install Issues
```bash
# Clear cache
npm cache clean --force

# Use npm mirror
npm config set registry https://registry.npmmirror.com

# Retry install
npm install --legacy-peer-deps
```

### TypeORM Migration Issues
```bash
# View migration status
npm run typeorm migration:show

# Revert last migration
npm run typeorm migration:revert

# Generate from current schema
npm run typeorm migration:generate -- -n Fresh
```

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| `instruction.md` | Complete business requirements & specifications |
| `IMPLEMENTATION_PLAN.md` | Detailed 9-phase roadmap |
| `PHASE_1_PROGRESS.md` | Phase 1 completion status & next steps |
| `README.md` | This file (project overview) |
| `docs/API.md` | (TBD) Full API reference |
| `docs/DATABASE.md` | (TBD) Schema documentation |
| `docs/DEPLOYMENT.md` | (TBD) Production deployment guide |

---

## 👥 Contributing

### Code Style
- TypeScript strict mode
- ESLint configured (oxlint)
- Prettier formatting
- Conventional commits
- Clear comments for complex logic

### Before Committing
```bash
npm run format
npm run lint
npm test
npm run build
```

### Git Workflow
1. Create feature branch: `git checkout -b feature/description`
2. Make changes, commit: `git commit -m "feat: description"`
3. Push: `git push origin feature/description`
4. Create PR with description

---

## 📞 Support & Contact

For questions or issues:
1. Check this README
2. See `PHASE_1_PROGRESS.md` for current status
3. Review `instruction.md` for business requirements
4. Check implementation plan for roadmap

---

## 📄 License

UNLICENSED (Private project)

---

## 🎯 Next Steps

1. ✅ Resolve npm install
2. ⏳ Run database migrations
3. ⏳ Create authentication module
4. ⏳ Seed initial system data
5. ⏳ Test role-based access control
6. ⏳ Complete Phase 1 verification

**Estimated:** 2-4 hours to Phase 1 completion

---

**Last Updated:** 2026-12-10  
**Current Phase:** 1 / 9 (In Progress)  
**Status:** Foundation Complete, Dependencies Pending
