# 🚀 Phase 2 - Implementation & Frontend Development

**Start Date:** December 11, 2026  
**Target Completion:** January 2027  
**Status:** ⏳ Planning  

---

## 📋 Phase 2 Overview

Phase 2 builds upon the Phase 1 foundation to deliver:
- ✅ Authentication & Security
- ✅ React Frontend Dashboard
- ✅ API Testing & Documentation
- ✅ Advanced Business Logic
- ✅ Additional Modules

---

## 🎯 Phase 2 Objectives

### Primary Goals
1. **User Authentication** - JWT-based login system
2. **Frontend Dashboard** - React UI for all Phase 1 APIs
3. **Role-Based UI Access** - Frontend respects RBAC
4. **Testing Infrastructure** - Unit, integration, E2E tests
5. **API Documentation** - Swagger/OpenAPI specs
6. **Advanced Workflows** - Complex approval chains

### Success Metrics
- ✅ 95%+ API endpoint coverage in frontend
- ✅ 80%+ test coverage for backend services
- ✅ < 2 second page load times
- ✅ 0 critical security vulnerabilities
- ✅ Full RBAC enforcement

---

## 📊 Detailed Implementation Plan

### **Sprint 1: Authentication & Security (Week 1)**

#### 1.1 Backend Authentication Module
**Files to Create:**
```
src/modules/auth/
├── auth.module.ts
├── auth.controller.ts
├── auth.service.ts
├── dto/
│   ├── login.dto.ts
│   ├── register.dto.ts
│   └── auth-response.dto.ts
├── guards/
│   └── jwt.guard.ts
├── strategies/
│   └── jwt.strategy.ts
└── decorators/
    ├── current-user.decorator.ts
    └── roles.decorator.ts
```

**Features:**
- User registration with email validation
- JWT token generation (access + refresh)
- Password hashing with bcrypt
- Token refresh mechanism
- Logout functionality
- Role-based route guards

**New Entity:**
```typescript
// UserEntity (extend from Phase 1)
@Entity('users')
export class UserEntity extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column()
  password_hash: string;

  @Column({ default: true })
  is_active: boolean;

  @ManyToOne(() => EmployeeEntity)
  employee: EmployeeEntity;

  @ManyToMany(() => RoleEntity)
  roles: RoleEntity[];

  @Column({ nullable: true })
  last_login: Date;

  @Column({ nullable: true })
  refresh_token_hash: string;
}
```

**Endpoints:**
```
POST   /auth/register        - Register new user
POST   /auth/login           - Login user
POST   /auth/refresh-token   - Refresh JWT token
POST   /auth/logout          - Logout user
GET    /auth/me              - Get current user
POST   /auth/change-password - Change password
```

#### 1.2 JWT Configuration
- Access Token TTL: 15 minutes
- Refresh Token TTL: 7 days
- Token signing with RS256
- Token validation on all protected routes

#### 1.3 Security Middleware
- Rate limiting (20 req/min per IP)
- CORS configuration
- Helmet.js for headers
- Input sanitization
- SQL injection prevention

**Implementation:**
```typescript
// main.ts additions
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(new ThrottlerGuard());
app.use(ValidationPipe);
```

---

### **Sprint 2: Frontend Foundation (Week 1-2)**

#### 2.1 React Project Setup
**Create:** `frontend/` directory with:
```
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Layout.tsx
│   │   │   └── Loading.tsx
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   └── RegisterForm.tsx
│   │   └── forms/
│   │       ├── CompanyForm.tsx
│   │       ├── EmployeeForm.tsx
│   │       └── RoleForm.tsx
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── CompanyPage.tsx
│   │   ├── EmployeePage.tsx
│   │   ├── RolePage.tsx
│   │   └── NotFoundPage.tsx
│   ├── services/
│   │   ├── api.ts
│   │   ├── authService.ts
│   │   ├── companyService.ts
│   │   └── employeeService.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useApi.ts
│   ├── contexts/
│   │   └── AuthContext.tsx
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── vite.config.ts
└── tsconfig.json
```

#### 2.2 Technology Stack
- **Framework:** React 18
- **Build:** Vite
- **Styling:** TailwindCSS + ShadcnUI
- **State Management:** Zustand or Context API
- **API Client:** Axios with interceptors
- **Routing:** React Router v6
- **Forms:** React Hook Form + Zod
- **Icons:** Lucide React

#### 2.3 Core Pages & Components

**Authentication Pages:**
- LoginPage - Email/password login
- RegisterPage - User registration
- ForgotPasswordPage - Password reset

**Management Pages:**
- DashboardPage - Overview & quick links
- CompanyPage - Create/edit companies
- EmployeePage - Employee management
- RolePage - Role configuration
- AuditPage - Audit logs viewer

**Common Components:**
- Navbar - Navigation & user menu
- Sidebar - Feature menu
- DataTable - Reusable table component
- Modal - Reusable dialog
- Form - Form wrapper with validation
- Loading - Loading spinner

#### 2.4 State Management
```typescript
// useAuthStore.ts (Zustand example)
interface AuthStore {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (role: string) => boolean;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  // ... implementation
}));
```

---

### **Sprint 3: API Integration & Testing (Week 2-3)**

#### 3.1 Backend API Enhancements

**Input Validation:**
```typescript
// Global validation pipe
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  }),
);
```

**New DTOs with Validation:**
```typescript
// company.dto.ts
import { IsString, IsEmail, MinLength, IsOptional } from 'class-validator';

export class CreateCompanyDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}
```

**Error Handling:**
```typescript
// Global exception filter
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost) {
    // Handle all exceptions with consistent format
    // Log to audit trail
    // Return proper HTTP status codes
  }
}
```

#### 3.2 API Documentation (Swagger)

**Installation:**
```bash
npm install @nestjs/swagger swagger-ui-express
```

**Setup:**
```typescript
// main.ts
const config = new DocumentBuilder()
  .setTitle('Rice Mill ERP API')
  .setDescription('The Rice Mill ERP API documentation')
  .setVersion('1.0')
  .addBearerAuth()
  .build();

const document = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api', app, document);
```

**Endpoint Documentation:**
```typescript
@Post('companies')
@ApiOperation({ summary: 'Create a new company' })
@ApiResponse({ status: 201, description: 'Company created' })
@ApiResponse({ status: 400, description: 'Invalid input' })
@ApiBearerAuth()
async createCompany(@Body() createCompanyDto: CreateCompanyDto) {
  // ... implementation
}
```

**Output:** Self-documenting API at `http://localhost:3000/api`

#### 3.3 Backend Testing

**Setup:**
```bash
npm install @nestjs/testing jest @types/jest ts-jest
```

**Unit Tests:**
```typescript
// company.service.spec.ts
describe('CompanyService', () => {
  let service: CompanyService;
  let repository: Repository<CompanyEntity>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CompanyService],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should create a company', async () => {
    const dto = { name: 'Test Company' };
    const result = await service.createCompany(dto);
    expect(result).toHaveProperty('id');
  });
});
```

**Integration Tests:**
```typescript
// company.controller.spec.ts
describe('CompanyController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('POST /companies should create company', () => {
    return request(app.getHttpServer())
      .post('/companies')
      .send({ name: 'Test' })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('id');
      });
  });
});
```

**Test Coverage Target:** 80%+

#### 3.4 Frontend API Integration

**API Client:**
```typescript
// services/api.ts
import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.VITE_API_URL,
  timeout: 10000,
});

// Request interceptor
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle token refresh or logout
    }
    return Promise.reject(error);
  },
);

export default apiClient;
```

**Service Layer:**
```typescript
// services/companyService.ts
import apiClient from './api';

export const companyService = {
  async getAll() {
    const { data } = await apiClient.get('/companies');
    return data;
  },

  async create(payload: CreateCompanyDto) {
    const { data } = await apiClient.post('/companies', payload);
    return data;
  },

  async update(id: string, payload: UpdateCompanyDto) {
    const { data } = await apiClient.patch(`/companies/${id}`, payload);
    return data;
  },
};
```

---

### **Sprint 4: Advanced Features (Week 3-4)**

#### 4.1 Advanced Approval Workflows

**Features:**
- Multi-level approval chains
- Conditional approvals (e.g., > Rs 100,000 needs GM approval)
- Delegation with temporary access
- Approval history & tracking
- Notifications on pending approvals

**New Entity:**
```typescript
@Entity('approval_chains')
export class ApprovalChainEntity extends BaseEntity {
  @Column()
  entity_type: string; // PaddyPurchase, SalesOrder, etc.

  @Column()
  level: number; // 1, 2, 3...

  @ManyToOne(() => RoleEntity)
  role: RoleEntity;

  @Column({ type: 'json', nullable: true })
  conditions: {
    min_amount?: number;
    max_amount?: number;
    scope_type?: string;
  };

  @Column({ default: true })
  is_active: boolean;
}
```

**Service Methods:**
```typescript
// approval.service.ts
async initiateApprovalChain(
  entityType: string,
  entityId: string,
  amount?: number,
  userId?: string,
): Promise<ApprovalWorkflowEntity> {
  // 1. Find approval chain for entity type
  // 2. Determine required approval levels
  // 3. Find users with required roles
  // 4. Create workflow with first level
  // 5. Send notifications
}

async approveAtLevel(
  workflowId: string,
  approverId: string,
  comments?: string,
): Promise<void> {
  // 1. Validate approval permission
  // 2. Record approval
  // 3. If all levels approved, mark as APPROVED
  // 4. If final, trigger action (e.g., post to ledger)
}
```

#### 4.2 Additional Modules (Phase 2)

**Module 1: Procurement**
```
Endpoints: 10+
- Manage vendors
- Create purchase orders
- Track deliveries
- Manage invoices
- Approval workflows
Entities: Vendor, PO, Delivery, Invoice
```

**Module 2: Inventory**
```
Endpoints: 8+
- Track stock levels
- Record movements
- Manage warehouses
- Physical counts
- Low stock alerts
Entities: StockItem, Movement, Warehouse
```

**Module 3: Production**
```
Endpoints: 10+
- Create production batches
- Track output
- Quality control
- Resource allocation
- Production reports
Entities: Batch, QC, Resource
```

**Module 4: Sales**
```
Endpoints: 8+
- Create sales orders
- Track shipments
- Manage customers
- Collections
- Sales reports
Entities: Order, Shipment, Customer
```

#### 4.3 Dashboard & Analytics

**Dashboard Components:**
- KPI Cards (Companies, Employees, Roles, Pending Approvals)
- Recent Activity Feed
- Approval Queue
- Role-based Quick Actions
- System Health Status

**Analytics Pages:**
- User Activity Report
- Approval Workflow Analytics
- System Usage Statistics
- Audit Log Viewer

---

### **Sprint 5: Deployment & Production (Week 4)**

#### 5.1 Production Deployment

**Backend:**
- Docker image optimization
- Production environment variables
- Database migration scripts
- Backup & restore procedures
- Monitoring setup (PM2 or systemd)

**Frontend:**
- Build optimization
- Asset minification
- Code splitting
- Performance monitoring
- Error tracking (Sentry)

**Database:**
- Production MySQL setup
- Backup automation
- Replication configuration
- Performance tuning
- Security hardening

#### 5.2 Monitoring & Logging

**Backend Monitoring:**
```typescript
// logger.service.ts
import * as winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});
```

**Frontend Error Tracking:**
```typescript
// Sentry setup
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

#### 5.3 Performance Optimization

**Backend:**
- Database query optimization (indexes)
- Caching strategy (Redis)
- API response compression
- Lazy loading of relations

**Frontend:**
- Code splitting by route
- Image optimization
- Lazy component loading
- CSS/JS minification

---

## 📅 Detailed Timeline

### Week 1
- **Days 1-2:** Authentication module implementation
- **Days 3-4:** React project setup & basic components
- **Days 5:** Integration & testing

### Week 2
- **Days 1-2:** Frontend page development (Company, Employee)
- **Days 3-4:** API documentation & validation
- **Days 5:** Integration testing

### Week 3
- **Days 1-2:** Advanced features (Approvals)
- **Days 3-4:** Additional modules (Procurement, Inventory)
- **Days 5:** Testing & bug fixes

### Week 4
- **Days 1-2:** More modules (Production, Sales)
- **Days 3-4:** Dashboard & Analytics
- **Days 5:** Production deployment

---

## 🎯 Success Criteria

| Criterion | Target | Status |
|-----------|--------|--------|
| Login functionality | 100% | ⏳ |
| Frontend pages | 95%+ | ⏳ |
| API documentation | 100% | ⏳ |
| Test coverage | 80%+ | ⏳ |
| Performance | <2s load | ⏳ |
| Security audit | 0 critical | ⏳ |
| Deployment ready | Yes | ⏳ |

---

## 📦 Dependencies to Add

**Backend:**
```json
{
  "@nestjs/jwt": "^12.0.0",
  "@nestjs/passport": "^10.0.0",
  "passport": "^0.7.0",
  "passport-jwt": "^4.0.1",
  "bcryptjs": "^2.4.3",
  "@nestjs/swagger": "^7.1.0",
  "swagger-ui-express": "^5.0.0",
  "@nestjs/throttler": "^5.0.0",
  "helmet": "^7.1.0",
  "class-validator": "^0.14.0",
  "class-transformer": "^0.5.1"
}
```

**Frontend:**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.20.0",
  "axios": "^1.6.0",
  "zustand": "^4.4.0",
  "react-hook-form": "^7.48.0",
  "zod": "^3.22.0",
  "tailwindcss": "^3.3.0",
  "@shadcn/ui": "^0.0.4",
  "lucide-react": "^0.292.0",
  "vite": "^5.0.0"
}
```

---

## 🚀 Getting Started

### Create Backend Auth Module
```bash
# Generate auth module
nest g mo modules/auth
nest g co modules/auth
nest g s modules/auth
```

### Create Frontend Project
```bash
# Create React app with Vite
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
```

### Next Step
Choose which sprint to start:
1. **Start with Auth** (backend foundation)
2. **Start with Frontend** (UI framework)
3. **Start with Tests** (quality focus)

---

## 📚 Reference Documents

After Phase 1 completion, refer to:
- [PHASE_1_COMPLETE.md](PHASE_1_COMPLETE.md)
- [QUICK_REFERENCE.md](QUICK_REFERENCE.md)
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)

---

**Status:** ✅ Phase 2 Plan Complete  
**Next Action:** Approve Sprint 1 & Begin Implementation  
**Estimated Duration:** 4-6 weeks  
**Team Size:** 2-3 developers  
