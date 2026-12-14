# Phase 3: Feature Implementation & API Integration

**Phase**: 3 - Feature Implementation  
**Status**: 🚀 STARTING  
**Date**: 2026-12-11 21:28  
**Duration**: 1-2 weeks estimated

---

## 🎯 Phase 3 Objectives

### Primary Goals
1. **API Integration** - Connect frontend to backend APIs
2. **Company Management** - Full CRUD operations
3. **Employee Management** - Staff records
4. **Dashboard Analytics** - Key metrics and charts
5. **Data Tables** - Display listings with pagination
6. **Forms** - Create/Edit functionality
7. **Error Handling** - Comprehensive error management
8. **Loading States** - UX improvements

---

## 📋 Implementation Roadmap

### Sprint 1: API Integration & Company Management (Days 1-5)

#### 1.1 API Setup & Integration
- [ ] Create API client/service
- [ ] Set up authentication headers
- [ ] Error handling middleware
- [ ] Loading state management
- [ ] Request/Response types

#### 1.2 Company Management
- [ ] List companies with pagination
- [ ] Create company form
- [ ] Edit company form
- [ ] Delete company with confirmation
- [ ] API integration for all CRUD ops

#### 1.3 Data Table Component
- [ ] Create reusable DataTable component
- [ ] Pagination support
- [ ] Search/filter
- [ ] Sort functionality
- [ ] Action buttons (Edit, Delete)

---

### Sprint 2: Employee & Additional Features (Days 6-10)

#### 2.1 Employee Management
- [ ] List employees
- [ ] Create employee form
- [ ] Edit employee
- [ ] Delete employee
- [ ] Bulk import (optional)

#### 2.2 Mills Management
- [ ] List mills
- [ ] Create mill form
- [ ] Edit mill
- [ ] Delete mill
- [ ] Mill capacity info

#### 2.3 Roles & Permissions
- [ ] Display roles list
- [ ] Create role
- [ ] Assign permissions
- [ ] Edit role
- [ ] Permission checkboxes

---

### Sprint 3: Dashboard & Polish (Days 11-14)

#### 3.1 Dashboard Analytics
- [ ] Key metrics cards
- [ ] Charts (Chart.js or similar)
- [ ] Recent activity
- [ ] Statistics display

#### 3.2 Audit Logs
- [ ] Display audit logs
- [ ] Filter by user
- [ ] Filter by action
- [ ] Date range filter
- [ ] Export logs

#### 3.3 Polish & Testing
- [ ] Error messages
- [ ] Success notifications
- [ ] Loading spinners
- [ ] Empty states
- [ ] Mobile testing

---

## 🏗️ Technical Architecture

### Frontend API Integration

```typescript
// services/api.ts
export class ApiService {
  async getCompanies(page: number, limit: number)
  async getCompany(id: string)
  async createCompany(data: CompanyDTO)
  async updateCompany(id: string, data: CompanyDTO)
  async deleteCompany(id: string)
  
  async getEmployees(companyId: string)
  async createEmployee(data: EmployeeDTO)
  async updateEmployee(id: string, data: EmployeeDTO)
  async deleteEmployee(id: string)
  
  // ... similar for Mills, Roles, etc.
}
```

### State Management

```typescript
// Using Zustand for global state
export const useCompanyStore = create((set) => ({
  companies: [],
  loading: false,
  error: null,
  
  fetchCompanies: async () => { /* ... */ },
  createCompany: async (data) => { /* ... */ },
  updateCompany: async (id, data) => { /* ... */ },
  deleteCompany: async (id) => { /* ... */ },
}))
```

### Component Structure

```typescript
// Pages use stores
function CompaniesPage() {
  const { companies, loading, fetchCompanies } = useCompanyStore()
  
  useEffect(() => {
    fetchCompanies()
  }, [])
  
  if (loading) return <Spinner />
  
  return (
    <MainLayout>
      <DataTable data={companies} columns={columns} />
    </MainLayout>
  )
}
```

---

## 🎨 Components to Create/Update

### New Components

| Component | Purpose | Complexity |
|-----------|---------|------------|
| `DataTable` | Display listings | Medium |
| `FormModal` | Create/Edit forms | Medium |
| `Spinner` | Loading state | Low |
| `ConfirmDialog` | Delete confirmation | Low |
| `Toast/Notification` | Success/Error messages | Medium |
| `Chart` | Dashboard analytics | High |
| `FilterBar` | Search/Filter | Medium |
| `PaginationControls` | Pagination UI | Medium |

### Updated Components

| Component | Updates |
|-----------|---------|
| `CompaniesPage` | Add table, forms, API integration |
| `EmployeesPage` | Add table, forms, API integration |
| `MillsPage` | Add table, forms, API integration |
| `RolesPage` | Add permissions, API integration |
| `DashboardPage` | Add charts, metrics |
| `AuditPage` | Add log viewer, filters |

---

## 📊 Backend API Endpoints

### Company Endpoints
```
POST   /api/v1/company/companies          Create
GET    /api/v1/company/companies          List
GET    /api/v1/company/companies/:id      Detail
PUT    /api/v1/company/companies/:id      Update
DELETE /api/v1/company/companies/:id      Delete
```

### Mills Endpoints
```
POST   /api/v1/company/mills              Create
GET    /api/v1/company/mills/:id          Detail
GET    /api/v1/company/:companyId/mills   List by company
DELETE /api/v1/company/mills/:id          Delete
```

### Employees Endpoints
```
POST   /api/v1/employees                  Create
GET    /api/v1/employees                  List
GET    /api/v1/employees/:id              Detail
PUT    /api/v1/employees/:id              Update
DELETE /api/v1/employees/:id              Delete
```

### Audit Endpoints
```
GET    /api/v1/audit                      List logs
GET    /api/v1/audit/:id                  Detail
POST   /api/v1/audit/export               Export logs
```

---

## 🔄 Data Flow

### Create Company Flow
```
User fills form
    ↓
Submit button clicked
    ↓
Validate form data
    ↓
Show loading spinner
    ↓
Call API (POST /companies)
    ↓
Success?
    ├─ Yes → Update store
    │       → Show success toast
    │       → Close modal
    │       → Refresh list
    └─ No → Show error toast
            Display error message
```

### List Companies Flow
```
Page loads
    ↓
useEffect triggered
    ↓
Show loading spinner
    ↓
Fetch from API (GET /companies)
    ↓
Store in Zustand state
    ↓
Render DataTable
    ↓
User can:
    ├─ Click Edit → Open form
    ├─ Click Delete → Confirm & delete
    ├─ Click Page → Pagination
    └─ Type Search → Filter list
```

---

## 📦 Dependencies to Add

```json
{
  "dependencies": {
    "chart.js": "^4.4.0",          // Charts
    "react-chartjs-2": "^5.2.0",   // React Chart wrapper
    "axios": "^1.6.0",             // HTTP client
    "zustand": "^4.4.0",           // Already have
    "react-toastify": "^9.1.0",    // Notifications
    "react-datepicker": "^4.21.0", // Date picker
    "framer-motion": "^10.16.0"    // Animations
  }
}
```

---

## 🎯 Detailed Sprint 1: Companies

### Day 1: API Service & Types

```typescript
// frontend/src/services/api.ts
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const CompanyAPI = {
  listCompanies: (page = 1, limit = 10) => 
    api.get('/company/companies', { params: { page, limit } }),
  
  getCompany: (id: string) => 
    api.get(`/company/companies/${id}`),
  
  createCompany: (data: CompanyFormData) => 
    api.post('/company/companies', data),
  
  updateCompany: (id: string, data: CompanyFormData) => 
    api.put(`/company/companies/${id}`, data),
  
  deleteCompany: (id: string) => 
    api.delete(`/company/companies/${id}`),
}
```

### Day 2: Zustand Store for Companies

```typescript
// frontend/src/stores/companyStore.ts
import { create } from 'zustand'
import { CompanyAPI } from '../services/api'

export const useCompanyStore = create((set, get) => ({
  companies: [],
  currentCompany: null,
  loading: false,
  error: null,
  page: 1,
  limit: 10,
  total: 0,
  
  fetchCompanies: async (page = 1) => {
    set({ loading: true })
    try {
      const response = await CompanyAPI.listCompanies(page, 10)
      set({
        companies: response.data.data,
        total: response.data.total,
        page,
        loading: false,
        error: null,
      })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },
  
  createCompany: async (data) => {
    try {
      await CompanyAPI.createCompany(data)
      await get().fetchCompanies(1)
      return { success: true }
    } catch (error) {
      set({ error: error.message })
      return { success: false, error: error.message }
    }
  },
  
  updateCompany: async (id, data) => {
    try {
      await CompanyAPI.updateCompany(id, data)
      await get().fetchCompanies(get().page)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },
  
  deleteCompany: async (id) => {
    try {
      await CompanyAPI.deleteCompany(id)
      await get().fetchCompanies(1)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },
}))
```

### Day 3: DataTable Component

```typescript
// frontend/src/components/DataTable.tsx
interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  onEdit?: (item: T) => void
  onDelete?: (item: T) => void
}

export function DataTable<T>({
  columns,
  data,
  loading,
  onEdit,
  onDelete,
}: DataTableProps<T>) {
  if (loading) return <Spinner />
  if (!data.length) return <EmptyState />
  
  return (
    <table className="w-full">
      <thead>...</thead>
      <tbody>
        {data.map((item) => (
          <tr key={item.id}>
            {columns.map((col) => (
              <td>{col.render(item[col.key])}</td>
            ))}
            <td>
              <button onClick={() => onEdit?.(item)}>Edit</button>
              <button onClick={() => onDelete?.(item)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
```

### Days 4-5: Forms & Integration

- Create CompanyForm component
- Update CompaniesPage to use store & table
- Add create/edit modal
- Add delete confirmation
- Test all CRUD operations

---

## 🧪 Testing Strategy

### Unit Tests
- API service functions
- Store actions
- Component rendering
- Form validation

### Integration Tests
- API calls with backend
- Store updates
- Component interactions
- Form submission

### E2E Tests
- Login flow
- Create company flow
- Edit company flow
- Delete company flow
- Pagination

---

## 📊 Success Criteria

### By End of Sprint 1
- [ ] API integration working
- [ ] Companies CRUD complete
- [ ] DataTable component working
- [ ] All errors handled
- [ ] Loading states visible
- [ ] No console errors

### By End of Phase 3
- [ ] All 6 modules functional
- [ ] Dashboard showing metrics
- [ ] Audit logs displaying
- [ ] All forms working
- [ ] Mobile responsive
- [ ] No broken links

---

## ⚠️ Known Considerations

1. **Error Handling** - Need comprehensive error handling for all API calls
2. **Loading States** - Show spinners during async operations
3. **Validation** - Form validation on client and server
4. **Permissions** - Respect role-based access
5. **Pagination** - Handle large datasets efficiently
6. **Search/Filter** - Optimize search performance
7. **Mobile** - Ensure mobile responsiveness
8. **Testing** - Write tests as you go

---

## 📚 Documentation Needed

- [ ] API Integration Guide
- [ ] Zustand Store Setup
- [ ] DataTable Component Usage
- [ ] Form Component Usage
- [ ] Error Handling Strategy
- [ ] Testing Guide

---

## 🚀 Starting Now!

**Next Steps:**
1. Install axios and other dependencies
2. Create API service
3. Create Zustand store
4. Create DataTable component
5. Update CompaniesPage
6. Test with backend

**Estimated Duration:** 1-2 weeks  
**Team Size:** 1 developer  
**Status:** 🚀 READY TO START

---

**Created**: 2026-12-11 21:28  
**Next Phase**: Phase 4 (Testing & Optimization)
