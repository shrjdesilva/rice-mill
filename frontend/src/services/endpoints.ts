import apiClient from './api';

export type QualityDecision = 'RELEASED' | 'DOWNGRADED' | 'REJECTED';

export interface CreateFinishedGoodsLotDto {
  source_production_output_id: string;
  quantity_kg: number;
  product_sku?: string;
  brand_name?: string;
  notes?: string;
}

export interface FinishedGoodsInspectionDto {
  decision: QualityDecision;
  reason: string;
  measurements?: Record<string, unknown>;
}

export interface CreatePackagingRunDto {
  source_finished_goods_lot_id: string;
  package_size_kg: number;
  package_count: number;
  product_sku?: string;
  brand_name?: string;
  packaging_material?: string;
  notes?: string;
}

export interface FinishedGoodsInspection extends FinishedGoodsInspectionDto {
  id: string;
  finished_goods_lot_id: string;
  inspected_at: string;
  inspected_by: string;
}

export interface FinishedGoodsLot {
  id: string;
  lot_number: string;
  barcode: string;
  ownership_type: string;
  owner_reference: string | null;
  source_production_output_id: string;
  source_finished_goods_lot_id: string | null;
  product_sku: string | null;
  brand_name: string | null;
  warehouse_name: string;
  original_quantity_kg: string;
  current_quantity_kg: string;
  quality_grade: string;
  status: 'QUARANTINE' | 'RELEASED' | 'DOWNGRADED' | 'REJECTED';
  package_count: number | null;
  package_size_kg: string | null;
  inspections?: FinishedGoodsInspection[];
  stock_movements?: Array<Record<string, unknown>>;
  source_production_output?: {
    id: string;
    output_type: string;
    production_batch?: { batch_number: string };
  };
  created_at: string;
}

export interface PackagingRun {
  id: string;
  source_finished_goods_lot_id: string;
  output_finished_goods_lot_id: string | null;
  ownership_type: string;
  owner_reference: string | null;
  product_sku: string | null;
  brand_name: string | null;
  packaging_material: string | null;
  package_count: number;
  package_size_kg: string;
  total_quantity_kg: string;
  output_lot?: FinishedGoodsLot | null;
  created_at: string;
}

export interface QualityFinishedGoodsListResponse<T> {
  data: T[];
  total?: number;
}

export interface DashboardMill {
  id: string;
  name: string;
  status: string;
  company_id?: string;
  company_name?: string;
  address?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminDashboardMill extends DashboardMill {
  company_id: string;
  company_name: string;
}

export interface EmployeeDepartment {
  id: string;
  name: string;
}

export interface EmployeeDesignation {
  id: string;
  department_id: string;
  name: string;
}

export interface Employee {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  hire_date: string | null;
  status: string;
  department_id: string;
  designation_id: string;
  department: EmployeeDepartment;
  designation: EmployeeDesignation;
}

export interface EmployeePage {
  data: Employee[];
  total: number;
  page: number;
  limit: number;
}

export interface EmployeeInput {
  employee_id: string;
  first_name: string;
  last_name: string;
  department_id: string;
  designation_id: string;
  email?: string;
  phone?: string;
  address?: string;
  hire_date?: string;
}

export const QualityFinishedGoodsAPI = {
  listFinishedGoods: (params?: { page?: number; limit?: number; mill_id?: string; status?: string }) =>
    apiClient.get<QualityFinishedGoodsListResponse<FinishedGoodsLot>>(
      '/api/v1/quality-finished-goods/lots',
      { params },
    ),

  getFinishedGoods: (id: string) =>
    apiClient.get<FinishedGoodsLot>(
      `/api/v1/quality-finished-goods/lots/${id}`,
    ),

  createFromOutput: (data: CreateFinishedGoodsLotDto) =>
    apiClient.post<FinishedGoodsLot>(
      '/api/v1/quality-finished-goods/lots',
      data,
    ),

  createInspection: (id: string, data: FinishedGoodsInspectionDto) =>
    apiClient.post<FinishedGoodsInspection>(
      `/api/v1/quality-finished-goods/lots/${id}/inspections`,
      data,
    ),

  createPackagingRun: (data: CreatePackagingRunDto) =>
    apiClient.post<{
      packaging_run: PackagingRun;
      finished_goods_lot: FinishedGoodsLot;
    }>(
      '/api/v1/quality-finished-goods/packaging-runs',
      data,
    ),

  listPackagingRuns: (params?: { page?: number; limit?: number; mill_id?: string }) =>
    apiClient.get<QualityFinishedGoodsListResponse<PackagingRun>>(
      '/api/v1/quality-finished-goods/packaging-runs',
      { params },
    ),
};

// Company API endpoints
export const CompanyAPI = {
  listCompanies: (page = 1, limit = 10) =>
    apiClient.get('/api/v1/company/companies', { params: { page, limit } }),

  getCompany: (id: string) => apiClient.get(`/api/v1/company/companies/${id}`),

  createCompany: (data: any) => apiClient.post('/api/v1/company/companies', data),

  updateCompany: (id: string, data: any) =>
    apiClient.put(`/api/v1/company/companies/${id}`, data),

  deleteCompany: (id: string) => apiClient.delete(`/api/v1/company/companies/${id}`),
};

// Mills API endpoints
export const MillAPI = {
  listMills: () => apiClient.get('/api/v1/company/mills'),

  getMill: (id: string) => apiClient.get(`/api/v1/company/mills/${id}`),

  createMill: (data: any) => apiClient.post('/api/v1/company/mills', data),

  updateMill: (id: string, data: any) =>
    apiClient.put(`/api/v1/company/mills/${id}`, data),

  deleteMill: (id: string) => apiClient.delete(`/api/v1/company/mills/${id}`),
};

// Branches & Warehouses API endpoints (M02-M03)
export const BranchWarehouseAPI = {
  listBranches: (mill_id?: string) =>
    apiClient.get('/api/v1/company/branches', { params: mill_id ? { mill_id } : undefined }),

  createBranch: (data: { mill_id: string; name: string; address?: string }) =>
    apiClient.post('/api/v1/company/branches', data),

  updateBranch: (id: string, data: { name?: string; address?: string; status?: string }) =>
    apiClient.put(`/api/v1/company/branches/${id}`, data),

  listWarehouses: (branch_id?: string) =>
    apiClient.get('/api/v1/company/warehouses', {
      params: branch_id ? { branch_id } : undefined,
    }),

  createWarehouse: (data: {
    branch_id: string;
    name: string;
    warehouse_type: string;
    address?: string;
    capacity_kg?: number;
  }) => apiClient.post('/api/v1/company/warehouses', data),

  updateWarehouse: (
    id: string,
    data: {
      name?: string;
      warehouse_type?: string;
      address?: string;
      capacity_kg?: number;
      status?: string;
    },
  ) => apiClient.put(`/api/v1/company/warehouses/${id}`, data),
};

// Legacy Mills API (kept for backwards compatibility)
export const MillsAPI = {
  getMill: (id: string) => apiClient.get(`/api/v1/company/mills/${id}`),

  createMill: (data: any) => apiClient.post('/api/v1/company/mills', data),

  listMillsByCompany: (companyId: string) =>
    apiClient.get(`/api/v1/company/companies/${companyId}/mills`),

  updateMill: (id: string, data: any) =>
    apiClient.put(`/api/v1/company/mills/${id}`, data),

  deleteMill: (id: string) => apiClient.delete(`/api/v1/company/mills/${id}`),
};

// Employees API endpoints
export const EmployeesAPI = {
  listEmployees: (page = 1, limit = 10) =>
    apiClient.get<EmployeePage>('/api/v1/employees', { params: { page, limit } }),

  getEmployee: (id: string) => apiClient.get<Employee>(`/api/v1/employees/${id}`),

  createEmployee: (data: EmployeeInput) =>
    apiClient.post<Employee>('/api/v1/employees', data),

  updateEmployee: (id: string, data: Partial<EmployeeInput>) =>
    apiClient.patch<Employee>(`/api/v1/employees/${id}`, data),

  terminateEmployee: (id: string, termination_date?: string) =>
    apiClient.post<Employee>(`/api/v1/employees/${id}/terminate`, {
      termination_date,
    }),

  listDepartments: () =>
    apiClient.get<EmployeeDepartment[]>('/api/v1/employees/departments'),

  createDepartment: (data: { name: string; description?: string }) =>
    apiClient.post<EmployeeDepartment>('/api/v1/employees/departments', data),

  listDesignations: (departmentId: string) =>
    apiClient.get<EmployeeDesignation[]>(
      `/api/v1/employees/departments/${departmentId}/designations`,
    ),

  createDesignation: (
    departmentId: string,
    data: { name: string; description?: string },
  ) =>
    apiClient.post<EmployeeDesignation>(
      `/api/v1/employees/departments/${departmentId}/designations`,
      data,
    ),
};

// Roles API endpoints
export const RolesAPI = {
  listRoles: (page = 1, limit = 10) =>
    apiClient.get('/api/v1/roles', { params: { page, limit } }),

  getRole: (id: string) => apiClient.get(`/api/v1/roles/${id}`),

  createRole: (data: any) => apiClient.post('/api/v1/roles', data),

  updateRole: (id: string, data: any) =>
    apiClient.put(`/api/v1/roles/${id}`, data),

  deleteRole: (id: string) => apiClient.post(`/api/v1/roles/${id}/deactivate`),

  listPermissions: () => apiClient.get('/api/v1/permissions'),

  assignPermissions: (roleId: string, permissionIds: string[]) =>
    apiClient.put(`/api/v1/roles/${roleId}`, { permission_ids: permissionIds }),

  delegateRole: (data: {
    user_id: string;
    role_id: string;
    valid_from?: string;
    valid_until: string;
  }) => apiClient.post('/api/v1/roles/delegate', data),

  revokeDelegation: (userRoleId: string) =>
    apiClient.post(`/api/v1/roles/revoke-delegation/${userRoleId}`, {}),

};

export const DashboardAPI = {
  getSystemOverview: () => apiClient.get('/api/v1/dashboard/system'),
  getOperationsOverview: () =>
    apiClient.get<{ mills: DashboardMill[] }>('/api/v1/dashboard/operations'),
  seedPermissions: () => apiClient.post('/api/v1/permissions/seed'),
  listAdminUsers: () => apiClient.get('/api/v1/dashboard/admin/users'),
  createAdminUser: (data: { email: string; password: string; company_id?: string }) =>
    apiClient.post('/api/v1/dashboard/admin/users', data),
  updateAdminUserStatus: (id: string, is_active: boolean) =>
    apiClient.patch(`/api/v1/dashboard/admin/users/${id}/status`, { is_active }),
  resetAdminUserPassword: (id: string, new_password: string) =>
    apiClient.post(`/api/v1/dashboard/admin/users/${id}/reset-password`, { new_password }),
  revokeAdminUserSessions: (id: string) =>
    apiClient.post(`/api/v1/dashboard/admin/users/${id}/revoke-sessions`, {}),
  listLoginHistory: () => apiClient.get('/api/v1/dashboard/admin/login-history'),
  listAccessReviews: () => apiClient.get('/api/v1/dashboard/admin/access-reviews'),
  createAccessReview: (data: {
    target_user_id: string;
    review_period: string;
    decision: string;
    notes?: string;
  }) => apiClient.post('/api/v1/dashboard/admin/access-reviews', data),
  listAdminMills: () => apiClient.get<AdminDashboardMill[]>('/api/v1/dashboard/admin/mills'),
  listAdminRoles: () => apiClient.get('/api/v1/dashboard/admin/roles'),
  listMillAccess: () => apiClient.get('/api/v1/dashboard/admin/mill-access'),
  listUserRoles: () => apiClient.get('/api/v1/dashboard/admin/user-roles'),
  grantMillAccess: (data: { user_id: string; mill_id: string }) =>
    apiClient.post('/api/v1/dashboard/admin/mill-access', data),
  revokeMillAccess: (id: string) =>
    apiClient.delete(`/api/v1/dashboard/admin/mill-access/${id}`),
  assignUserRole: (data: { user_id: string; role_id: string }) =>
    apiClient.post('/api/v1/dashboard/admin/user-roles', data),
  revokeUserRole: (id: string) =>
    apiClient.delete(`/api/v1/dashboard/admin/user-roles/${id}`),
};

// Audit & Approvals API endpoints (M07-M08)
export const AuditAPI = {
  listLogs: (params?: {
    page?: number;
    limit?: number;
    entity_type?: string;
    action?: string;
    search?: string;
  }) => apiClient.get('/api/v1/audit/logs', { params }),

  listApprovals: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    workflow_type?: string;
  }) => apiClient.get('/api/v1/audit/approvals', { params }),

  approveWorkflow: (id: string, reason: string) =>
    apiClient.post(`/api/v1/audit/approvals/${id}/approve`, { reason }),

  rejectWorkflow: (id: string, reason: string) =>
    apiClient.post(`/api/v1/audit/approvals/${id}/reject`, { reason }),
};

// System Configuration API endpoints (M09)
export const SystemConfigAPI = {
  listConfigs: (params?: { category?: string; mill_id?: string }) =>
    apiClient.get('/api/v1/system-config', { params }),

  upsertConfig: (data: {
    category: string;
    config_key: string;
    config_value: Record<string, unknown> | string | number | boolean;
    mill_id?: string;
    description?: string;
  }) => apiClient.put('/api/v1/system-config', data),

  seedDefaults: () => apiClient.post('/api/v1/system-config/seed-defaults'),
};

// Phase 2: Farmers & Farms API endpoints (M11)
export const FarmersAPI = {
  listFarmers: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    district?: string;
    status?: string;
  }) => apiClient.get('/api/v1/farmers', { params }),

  checkDuplicate: (data: { nic_number?: string; phone?: string; full_name?: string }) =>
    apiClient.post('/api/v1/farmers/check-duplicate', data),

  getFarmer: (id: string) => apiClient.get(`/api/v1/farmers/${id}`),

  createFarmer: (data: any) => apiClient.post('/api/v1/farmers', data),

  updateFarmer: (id: string, data: any) => apiClient.put(`/api/v1/farmers/${id}`, data),

  listFarms: (farmerId: string) => apiClient.get(`/api/v1/farmers/${farmerId}/farms`),

  createFarm: (farmerId: string, data: any) =>
    apiClient.post(`/api/v1/farmers/${farmerId}/farms`, data),

  updateFarm: (farmerId: string, farmId: string, data: any) =>
    apiClient.put(`/api/v1/farmers/${farmerId}/farms/${farmId}`, data),
};

// Phase 2: Paddy Varieties & Pricing API endpoints (M12)
export const PaddyPricingAPI = {
  listVarieties: () => apiClient.get('/api/v1/paddy-pricing/varieties'),

  createVariety: (data: any) => apiClient.post('/api/v1/paddy-pricing/varieties', data),

  seedDefaultVarieties: () =>
    apiClient.post('/api/v1/paddy-pricing/varieties/seed-defaults'),

  updateVariety: (id: string, data: any) =>
    apiClient.put(`/api/v1/paddy-pricing/varieties/${id}`, data),

  listPriceRules: (params?: {
    variety_id?: string;
    approval_status?: string;
    season?: string;
  }) => apiClient.get('/api/v1/paddy-pricing/rules', { params }),

  createPriceRule: (data: any) => apiClient.post('/api/v1/paddy-pricing/rules', data),

  approvePriceRule: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/paddy-pricing/rules/${id}/approve`, { approval_notes }),

  rejectPriceRule: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/paddy-pricing/rules/${id}/reject`, { approval_notes }),

  calculatePrice: (data: any) => apiClient.post('/api/v1/paddy-pricing/calculate', data),
};

// Phase 3: Procurement, Weighbridge & Fleet API endpoints (M13-M15)
export const ProcurementAPI = {
  // M15 Fleet
  listVehicles: () => apiClient.get('/api/v1/procurement/vehicles'),
  createVehicle: (data: any) => apiClient.post('/api/v1/procurement/vehicles', data),
  listDrivers: () => apiClient.get('/api/v1/procurement/drivers'),
  createDriver: (data: any) => apiClient.post('/api/v1/procurement/drivers', data),
  listTrips: (mill_id?: string) =>
    apiClient.get('/api/v1/procurement/trips', { params: mill_id ? { mill_id } : undefined }),
  createTrip: (data: any) => apiClient.post('/api/v1/procurement/trips', data),

  // M14 Weighbridge
  listDevices: () => apiClient.get('/api/v1/procurement/weighbridge/devices'),
  createDevice: (data: any) => apiClient.post('/api/v1/procurement/weighbridge/devices', data),
  listTickets: (mill_id?: string) =>
    apiClient.get('/api/v1/procurement/weighbridge/tickets', {
      params: mill_id ? { mill_id } : undefined,
    }),
  createTicket: (data: any) => apiClient.post('/api/v1/procurement/weighbridge/tickets', data),
  completeTicketTare: (id: string, tare_weight_kg: number) =>
    apiClient.post(`/api/v1/procurement/weighbridge/tickets/${id}/complete-tare`, {
      tare_weight_kg,
    }),
  verifyTicket: (id: string) =>
    apiClient.post(`/api/v1/procurement/weighbridge/tickets/${id}/verify`),
  voidTicket: (id: string, void_reason: string) =>
    apiClient.post(`/api/v1/procurement/weighbridge/tickets/${id}/void`, { void_reason }),

  // M13 Paddy Purchases
  listPurchases: (params?: { mill_id?: string; status?: string }) =>
    apiClient.get('/api/v1/procurement/purchases', { params }),
  createPurchase: (data: any) => apiClient.post('/api/v1/procurement/purchases', data),
  approvePurchase: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/procurement/purchases/${id}/approve`, { approval_notes }),
  rejectPurchase: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/procurement/purchases/${id}/reject`, { approval_notes }),
};

// Phase 4: Farmer Payments & Settlements API endpoints (M16)
export const FarmerSettlementsAPI = {
  listPayments: (params?: { farmer_id?: string; status?: string }) =>
    apiClient.get('/api/v1/farmer-settlements/payments', { params }),

  createPayment: (data: any) => apiClient.post('/api/v1/farmer-settlements/payments', data),

  approvePayment: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/farmer-settlements/payments/${id}/approve`, { approval_notes }),

  rejectPayment: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/farmer-settlements/payments/${id}/reject`, { approval_notes }),

  allocatePayment: (id: string, data: { purchase_id: string; allocated_amount_lkr: number; notes?: string }) =>
    apiClient.post(`/api/v1/farmer-settlements/payments/${id}/allocate`, data),

  reversePayment: (id: string, reason: string) =>
    apiClient.post(`/api/v1/farmer-settlements/payments/${id}/reverse`, { reason }),

  getFarmerLedger: (farmerId: string) =>
    apiClient.get(`/api/v1/farmer-settlements/farmers/${farmerId}/ledger`),
};

// Phase 5: Drying, Production Costing & By-Products API endpoints (M19, M20, M23)
export const DryingCostingByProductsAPI = {
  listDryingBatches: (mill_id?: string) =>
    apiClient.get('/api/v1/drying-costing-byproducts/drying-batches', {
      params: mill_id ? { mill_id } : undefined,
    }),
  createDryingBatch: (data: any) =>
    apiClient.post('/api/v1/drying-costing-byproducts/drying-batches', data),
  completeDryingBatch: (id: string, data: any) =>
    apiClient.post(`/api/v1/drying-costing-byproducts/drying-batches/${id}/complete`, data),

  listBatchCosts: (mill_id?: string) =>
    apiClient.get('/api/v1/drying-costing-byproducts/batch-costs', {
      params: mill_id ? { mill_id } : undefined,
    }),
  upsertBatchCost: (data: any) =>
    apiClient.put('/api/v1/drying-costing-byproducts/batch-costs', data),

  listByProducts: (params?: { mill_id?: string; ownership_type?: string }) =>
    apiClient.get('/api/v1/drying-costing-byproducts/byproducts', { params }),
  createByProduct: (data: any) =>
    apiClient.post('/api/v1/drying-costing-byproducts/byproducts', data),
  dispatchByProduct: (id: string, data: { quantity_kg: number; disposition: string; notes?: string }) =>
    apiClient.post(`/api/v1/drying-costing-byproducts/byproducts/${id}/dispatch`, data),
};

// Phase 6: Products, Shops & Field Sales API endpoints (M28-M30)
export const CommercialAPI = {
  listProducts: () => apiClient.get('/api/v1/commercial/products'),
  createProduct: (data: any) => apiClient.post('/api/v1/commercial/products', data),

  listShops: (territory?: string) =>
    apiClient.get('/api/v1/commercial/shops', { params: territory ? { territory } : undefined }),
  createShop: (data: any) => apiClient.post('/api/v1/commercial/shops', data),
  approveShop: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/commercial/shops/${id}/approve`, { approval_notes }),
  rejectShop: (id: string, approval_notes: string) =>
    apiClient.post(`/api/v1/commercial/shops/${id}/reject`, { approval_notes }),
  updateShopCredit: (id: string, data: any) =>
    apiClient.put(`/api/v1/commercial/shops/${id}/credit`, data),

  listVisits: (shop_id?: string) =>
    apiClient.get('/api/v1/commercial/visits', { params: shop_id ? { shop_id } : undefined }),
  recordVisit: (data: any) => apiClient.post('/api/v1/commercial/visits', data),
};

// Phase 7: Sales Orders, Invoices, Deliveries, Returns & Credit Collections (M31-M35)
export const SalesCreditAPI = {
  listOrders: () => apiClient.get('/api/v1/sales-credit/orders'),
  createOrder: (data: any) => apiClient.post('/api/v1/sales-credit/orders', data),
  approveCreditException: (id: string, notes: string) =>
    apiClient.post(`/api/v1/sales-credit/orders/${id}/approve-credit`, { notes }),
  createInvoiceFromOrder: (orderId: string) =>
    apiClient.post(`/api/v1/sales-credit/orders/${orderId}/invoice`),

  listInvoices: (shop_id?: string) =>
    apiClient.get('/api/v1/sales-credit/invoices', { params: shop_id ? { shop_id } : undefined }),

  listDeliveries: () => apiClient.get('/api/v1/sales-credit/deliveries'),
  createDelivery: (data: any) => apiClient.post('/api/v1/sales-credit/deliveries', data),
  confirmPod: (id: string, pod_receiver_name: string) =>
    apiClient.post(`/api/v1/sales-credit/deliveries/${id}/pod`, { pod_receiver_name }),

  listReturns: () => apiClient.get('/api/v1/sales-credit/returns'),
  createReturn: (data: any) => apiClient.post('/api/v1/sales-credit/returns', data),
  quarantineReturn: (id: string) =>
    apiClient.post(`/api/v1/sales-credit/returns/${id}/quarantine`),
  issueCreditNote: (id: string, data: any) =>
    apiClient.post(`/api/v1/sales-credit/returns/${id}/credit-note`, data),

  listReceipts: (shop_id?: string) =>
    apiClient.get('/api/v1/sales-credit/receipts', { params: shop_id ? { shop_id } : undefined }),
  recordReceipt: (data: any) => apiClient.post('/api/v1/sales-credit/receipts', data),
  allocateReceipt: (id: string, data: { invoice_id: string; allocated_amount_lkr: number }) =>
    apiClient.post(`/api/v1/sales-credit/receipts/${id}/allocate`, data),
  bounceCheque: (id: string, bounced_reason: string) =>
    apiClient.post(`/api/v1/sales-credit/receipts/${id}/bounce`, { bounced_reason }),

  getCustomerLedger: (shopId: string) =>
    apiClient.get(`/api/v1/sales-credit/shops/${shopId}/ledger`),
};

// Phase 8: Double-Entry Finance, Accounting & Management BI API endpoints (M36)
export const FinanceAPI = {
  listAccounts: () => apiClient.get('/api/v1/finance/accounts'),
  createAccount: (data: any) => apiClient.post('/api/v1/finance/accounts', data),
  seedStarterCoa: () => apiClient.post('/api/v1/finance/accounts/seed-starter'),

  listJournals: () => apiClient.get('/api/v1/finance/journals'),
  createJournal: (data: any) => apiClient.post('/api/v1/finance/journals', data),
  postJournal: (id: string) => apiClient.post(`/api/v1/finance/journals/${id}/post`),
  reverseJournal: (id: string, reason: string) =>
    apiClient.post(`/api/v1/finance/journals/${id}/reverse`, { reason }),

  getFinancialStatements: () => apiClient.get('/api/v1/finance/statements'),
  getBiOverview: () => apiClient.get('/api/v1/finance/bi-overview'),
};

// Phase 9: Suppliers, Maintenance & Utilities API endpoints (M17, M26, M27)
export const OperationsSupportAPI = {
  listSuppliers: () => apiClient.get('/api/v1/operations-support/suppliers'),
  createSupplier: (data: any) => apiClient.post('/api/v1/operations-support/suppliers', data),
  listPurchaseOrders: () => apiClient.get('/api/v1/operations-support/purchase-orders'),
  createPurchaseOrder: (data: any) =>
    apiClient.post('/api/v1/operations-support/purchase-orders', data),
  approvePurchaseOrder: (id: string) =>
    apiClient.post(`/api/v1/operations-support/purchase-orders/${id}/approve`),
  threeWayMatch: (id: string, data: { grn_received_amount_lkr: number; invoiced_amount_lkr: number }) =>
    apiClient.post(`/api/v1/operations-support/purchase-orders/${id}/three-way-match`, data),

  listMachines: () => apiClient.get('/api/v1/operations-support/machines'),
  createMachine: (data: any) => apiClient.post('/api/v1/operations-support/machines', data),
  listWorkOrders: () => apiClient.get('/api/v1/operations-support/work-orders'),
  createWorkOrder: (data: any) => apiClient.post('/api/v1/operations-support/work-orders', data),
  completeWorkOrder: (id: string, data: any) =>
    apiClient.post(`/api/v1/operations-support/work-orders/${id}/complete`, data),

  listUtilities: (mill_id?: string) =>
    apiClient.get('/api/v1/operations-support/utilities', {
      params: mill_id ? { mill_id } : undefined,
    }),
  recordUtility: (data: any) => apiClient.post('/api/v1/operations-support/utilities', data),
};

// User/Profile API
export const UserAPI = {
  getCurrentUser: () => apiClient.get('/users/profile'),

  updateProfile: (data: any) => apiClient.put('/users/profile', data),

  changePassword: (data: any) => apiClient.post('/users/change-password', data),
};

// Phase 4: Inventory & Production API endpoints
export const InventoryProductionAPI = {
  getSummary: () => apiClient.get('/api/v1/inventory-production/summary'),

  // Paddy Lots
  listPaddyLots: (params?: {
    page?: number;
    limit?: number;
    ownership_type?: string;
    mill_id?: string;
    status?: string;
  }) => apiClient.get('/api/v1/inventory-production/paddy-lots', { params }),

  getPaddyLot: (id: string) =>
    apiClient.get(`/api/v1/inventory-production/paddy-lots/${id}`),

  createPaddyLot: (data: any) =>
    apiClient.post('/api/v1/inventory-production/paddy-lots', data),

  updatePaddyLotStatus: (id: string, data: { status: string; notes?: string }) =>
    apiClient.put(`/api/v1/inventory-production/paddy-lots/${id}/status`, data),

  // Immutable Stock Ledger
  listStockMovements: (params?: {
    paddy_lot_id?: string;
    mill_id?: string;
    page?: number;
    limit?: number;
  }) => apiClient.get('/api/v1/inventory-production/stock-movements', { params }),

  recordStockMovement: (data: any) =>
    apiClient.post('/api/v1/inventory-production/stock-movements', data),

  reverseStockMovement: (id: string, reason: string) =>
    apiClient.post(`/api/v1/inventory-production/stock-movements/${id}/reverse`, {
      reason,
    }),

  // Production Batches & Reconciliation
  listProductionBatches: (params?: {
    page?: number;
    limit?: number;
    batch_type?: string;
    status?: string;
    mill_id?: string;
  }) => apiClient.get('/api/v1/inventory-production/production-batches', { params }),

  getProductionBatch: (id: string) =>
    apiClient.get(`/api/v1/inventory-production/production-batches/${id}`),

  createProductionBatch: (data: any) =>
    apiClient.post('/api/v1/inventory-production/production-batches', data),

  updateBatchStatus: (id: string, data: any) =>
    apiClient.put(`/api/v1/inventory-production/production-batches/${id}/status`, data),

  recordProductionOutputs: (id: string, data: any) =>
    apiClient.post(`/api/v1/inventory-production/production-batches/${id}/outputs`, data),

  reviewVariance: (
    id: string,
    data: { decision: 'APPROVED' | 'REJECTED'; investigation_notes: string },
  ) =>
    apiClient.post(
      `/api/v1/inventory-production/production-batches/${id}/variance/review`,
      data,
    ),
};

// Phase 10: HR Attendance, Leave, Payroll & M21 Production Planning
export const HrPlanningAPI = {
  listAttendance: (millId?: string) =>
    apiClient.get('/api/v1/hr-planning/attendance', { params: millId ? { mill_id: millId } : {} }),
  recordAttendance: (data: any) => apiClient.post('/api/v1/hr-planning/attendance', data),

  listLeaves: () => apiClient.get('/api/v1/hr-planning/leaves'),
  createLeave: (data: any) => apiClient.post('/api/v1/hr-planning/leaves', data),
  approveLeave: (id: string) => apiClient.post(`/api/v1/hr-planning/leaves/${id}/approve`, {}),
  rejectLeave: (id: string) => apiClient.post(`/api/v1/hr-planning/leaves/${id}/reject`, {}),

  listPayroll: (payPeriod?: string) =>
    apiClient.get('/api/v1/hr-planning/payroll', { params: payPeriod ? { pay_period: payPeriod } : {} }),
  createPayroll: (data: any) => apiClient.post('/api/v1/hr-planning/payroll', data),
  approvePayroll: (id: string) => apiClient.post(`/api/v1/hr-planning/payroll/${id}/approve`, {}),
  markPayrollPaid: (id: string) => apiClient.post(`/api/v1/hr-planning/payroll/${id}/mark-paid`, {}),

  listSchedules: (millId?: string) =>
    apiClient.get('/api/v1/hr-planning/schedules', { params: millId ? { mill_id: millId } : {} }),
  createSchedule: (data: any) => apiClient.post('/api/v1/hr-planning/schedules', data),
  completeSchedule: (id: string, data: { actual_output_kg: number; notes?: string }) =>
    apiClient.post(`/api/v1/hr-planning/schedules/${id}/complete`, data),
};

// M24 Advanced Rice Packaging API (Enhancement to QualityFinishedGoodsModule)
export const AdvancedPackagingAPI = {
  listBagSizes: () => apiClient.get('/api/v1/quality-finished-goods/packaging/bag-sizes'),
  seedDefaultBagSizes: () =>
    apiClient.post('/api/v1/quality-finished-goods/packaging/bag-sizes/seed-defaults', {}),
  createBagSize: (data: any) =>
    apiClient.post('/api/v1/quality-finished-goods/packaging/bag-sizes', data),

  listBagDesigns: () => apiClient.get('/api/v1/quality-finished-goods/packaging/bag-designs'),
  createBagDesign: (data: any) =>
    apiClient.post('/api/v1/quality-finished-goods/packaging/bag-designs', data),

  listMaterials: (millId?: string) =>
    apiClient.get('/api/v1/quality-finished-goods/packaging/materials', {
      params: millId ? { mill_id: millId } : {},
    }),
  createMaterial: (data: any) =>
    apiClient.post('/api/v1/quality-finished-goods/packaging/materials', data),
  recordMaterialMovement: (id: string, data: any) =>
    apiClient.post(`/api/v1/quality-finished-goods/packaging/materials/${id}/movements`, data),

  listPackingOrders: (millId?: string) =>
    apiClient.get('/api/v1/quality-finished-goods/packaging/orders', {
      params: millId ? { mill_id: millId } : {},
    }),
  createPackingOrder: (data: any) =>
    apiClient.post('/api/v1/quality-finished-goods/packaging/orders', data),
  recordPackingOutput: (id: string, data: any) =>
    apiClient.post(`/api/v1/quality-finished-goods/packaging/orders/${id}/output`, data),
  listWeightChecks: (id: string) =>
    apiClient.get(`/api/v1/quality-finished-goods/packaging/orders/${id}/weight-checks`),
  recordWeightCheck: (id: string, data: any) =>
    apiClient.post(`/api/v1/quality-finished-goods/packaging/orders/${id}/weight-checks`, data),
  approvePackingOrder: (id: string, data?: { acknowledge_variance?: boolean; notes?: string }) =>
    apiClient.post(`/api/v1/quality-finished-goods/packaging/orders/${id}/approve`, data || {}),

  listRepackingOrders: (millId?: string) =>
    apiClient.get('/api/v1/quality-finished-goods/packaging/repacking', {
      params: millId ? { mill_id: millId } : {},
    }),
  createRepackingOrder: (data: any) =>
    apiClient.post('/api/v1/quality-finished-goods/packaging/repacking', data),

  getReports: (millId?: string) =>
    apiClient.get('/api/v1/quality-finished-goods/packaging/reports', {
      params: millId ? { mill_id: millId } : {},
    }),
};

// M01 – Enterprise Company Management API
export const M01CompanyAPI = {
  getDashboard: () => apiClient.get('/api/v1/m01/companies/dashboard'),
  listDirectory: (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
    apiClient.get('/api/v1/m01/companies/directory', { params }),
  register: (data: any) => apiClient.post('/api/v1/m01/companies/register', data),
  getProfile: (id: string) => apiClient.get(`/api/v1/m01/companies/${id}/profile`),
  upsertLegal: (id: string, data: any) => apiClient.put(`/api/v1/m01/companies/${id}/legal`, data),
  addAddress: (id: string, data: any) => apiClient.post(`/api/v1/m01/companies/${id}/addresses`, data),
  addContact: (id: string, data: any) => apiClient.post(`/api/v1/m01/companies/${id}/contacts`, data),
  addActivity: (id: string, data: any) => apiClient.post(`/api/v1/m01/companies/${id}/activities`, data),
  addDirector: (id: string, data: any) => apiClient.post(`/api/v1/m01/companies/${id}/directors`, data),
  addShareholder: (id: string, data: any) => apiClient.post(`/api/v1/m01/companies/${id}/shareholders`, data),
  uploadDocument: (id: string, data: any) => apiClient.post(`/api/v1/m01/companies/${id}/documents`, data),
  verifyDocument: (id: string, docId: string) =>
    apiClient.post(`/api/v1/m01/companies/${id}/documents/${docId}/verify`, {}),
  upsertBranding: (id: string, data: any) => apiClient.put(`/api/v1/m01/companies/${id}/branding`, data),
  upsertFinancialIdentity: (id: string, data: any) =>
    apiClient.put(`/api/v1/m01/companies/${id}/financial-identity`, data),
  submit: (id: string, reason: string) => apiClient.post(`/api/v1/m01/companies/${id}/submit`, { reason }),
  approve: (id: string, reason: string) => apiClient.post(`/api/v1/m01/companies/${id}/approve`, { reason }),
  reject: (id: string, reason: string) => apiClient.post(`/api/v1/m01/companies/${id}/reject`, { reason }),
  suspend: (id: string, reason: string) => apiClient.post(`/api/v1/m01/companies/${id}/suspend`, { reason }),
  reactivate: (id: string, reason: string) => apiClient.post(`/api/v1/m01/companies/${id}/reactivate`, { reason }),
  close: (id: string, reason: string) => apiClient.post(`/api/v1/m01/companies/${id}/close`, { reason }),
};

// M02 – Mill & Branch Management API
export const M02MillBranchAPI = {
  getDashboard: () => apiClient.get('/api/v1/m02/dashboard'),
  getHierarchy: () => apiClient.get('/api/v1/m02/hierarchy'),
  registerMill: (data: any) => apiClient.post('/api/v1/m02/mills', data),
  approveMill: (id: string) => apiClient.post(`/api/v1/m02/mills/${id}/approve`, {}),
  getMillProfile: (id: string) => apiClient.get(`/api/v1/m02/mills/${id}/profile`),
  addCapacity: (millId: string, data: any) => apiClient.post(`/api/v1/m02/mills/${millId}/capacities`, data),
  addInfrastructure: (millId: string, data: any) =>
    apiClient.post(`/api/v1/m02/mills/${millId}/infrastructure`, data),
  addSchedule: (millId: string, data: any) => apiClient.post(`/api/v1/m02/mills/${millId}/schedules`, data),
  seedDepartments: (millId: string) => apiClient.post(`/api/v1/m02/mills/${millId}/departments/seed-defaults`, {}),
  addDepartment: (millId: string, data: any) => apiClient.post(`/api/v1/m02/mills/${millId}/departments`, data),
  recordShutdown: (millId: string, data: any) => apiClient.post(`/api/v1/m02/mills/${millId}/shutdown`, data),
  reopenMill: (millId: string, reason: string) => apiClient.post(`/api/v1/m02/mills/${millId}/reopen`, { reason }),
  registerBranch: (data: any) => apiClient.post('/api/v1/m02/branches', data),
  createAssignment: (data: any) => apiClient.post('/api/v1/m02/employee-assignments', data),
  createTransfer: (data: any) => apiClient.post('/api/v1/m02/transfers', data),
  approveTransfer: (id: string) => apiClient.post(`/api/v1/m02/transfers/${id}/approve`, {}),
  receiveTransfer: (id: string, data: { received_kg: number; notes?: string }) =>
    apiClient.post(`/api/v1/m02/transfers/${id}/receive`, data),
};

// M03 – Warehouse & Location Management API
export const M03WarehouseAPI = {
  getDashboard: () => apiClient.get('/api/v1/m03/dashboard'),
  registerWarehouse: (data: any) => apiClient.post('/api/v1/m03/warehouses', data),
  getProfile: (id: string) => apiClient.get(`/api/v1/m03/warehouses/${id}/profile`),
  createZone: (whId: string, data: any) => apiClient.post(`/api/v1/m03/warehouses/${whId}/zones`, data),
  createBin: (whId: string, data: any) => apiClient.post(`/api/v1/m03/warehouses/${whId}/bins`, data),
  createTransfer: (data: any) => apiClient.post('/api/v1/m03/transfers', data),
  approveTransfer: (id: string) => apiClient.post(`/api/v1/m03/transfers/${id}/approve`, {}),
  recordAudit: (whId: string, data: any) => apiClient.post(`/api/v1/m03/warehouses/${whId}/audits`, data),
};

// M04 – Extended HR (Advances, Loans, Performance & Documents)
export const M04HrExtendedAPI = {
  listAdvances: () => apiClient.get('/api/v1/m04/advances'),
  createAdvance: (data: any) => apiClient.post('/api/v1/m04/advances', data),
  approveAdvance: (id: string) => apiClient.post(`/api/v1/m04/advances/${id}/approve`, {}),
  listLoans: () => apiClient.get('/api/v1/m04/loans'),
  createLoan: (data: any) => apiClient.post('/api/v1/m04/loans', data),
  approveLoan: (id: string) => apiClient.post(`/api/v1/m04/loans/${id}/approve`, {}),
  repayLoan: (id: string, repayment_lkr: number) =>
    apiClient.post(`/api/v1/m04/loans/${id}/repay`, { repayment_lkr }),
  listPerformance: () => apiClient.get('/api/v1/m04/performance'),
  createPerformance: (data: any) => apiClient.post('/api/v1/m04/performance', data),
  listDocuments: () => apiClient.get('/api/v1/m04/documents'),
  uploadDocument: (data: any) => apiClient.post('/api/v1/m04/documents', data),
};

// M06 – Enterprise RBAC API
export const M06RbacAPI = {
  getDashboard: () => apiClient.get('/api/v1/m06/dashboard'),
  copyRole: (id: string, data: { new_name: string; role_code?: string; category?: string }) =>
    apiClient.post(`/api/v1/m06/roles/${id}/copy`, data),
  createOverride: (data: any) => apiClient.post('/api/v1/m06/overrides', data),
  approveOverride: (id: string) => apiClient.post(`/api/v1/m06/overrides/${id}/approve`, {}),
  createDataScope: (data: any) => apiClient.post('/api/v1/m06/data-scopes', data),
  createDelegation: (data: any) => apiClient.post('/api/v1/m06/delegations', data),
  seedTemplates: () => apiClient.post('/api/v1/m06/templates/seed-defaults', {}),
  seedConflicts: () => apiClient.post('/api/v1/m06/conflicts/seed-defaults', {}),
  detectConflicts: () => apiClient.get('/api/v1/m06/conflicts/detect'),
  emergencyRevoke: (user_id: string, reason: string) =>
    apiClient.post('/api/v1/m06/emergency-revoke', { user_id, reason }),
};

// M07 – Approval & Authority Engine API
export const M07ApprovalAPI = {
  getDashboard: () => apiClient.get('/api/v1/m07/dashboard'),
  createAuthority: (data: any) => apiClient.post('/api/v1/m07/authorities', data),
  revokeAuthority: (id: string, reason: string) =>
    apiClient.post(`/api/v1/m07/authorities/${id}/revoke`, { reason }),
  seedWorkflows: () => apiClient.post('/api/v1/m07/workflows/seed-defaults', {}),
  createWorkflow: (data: any) => apiClient.post('/api/v1/m07/workflows', data),
  submitRequest: (data: any) => apiClient.post('/api/v1/m07/requests', data),
  getRequestDetails: (id: string) => apiClient.get(`/api/v1/m07/requests/${id}`),
  decideRequest: (id: string, data: { action: string; comment: string }) =>
    apiClient.post(`/api/v1/m07/requests/${id}/decide`, data),
  resubmitRequest: (id: string, reason: string) =>
    apiClient.post(`/api/v1/m07/requests/${id}/resubmit`, { reason }),
  markPosted: (id: string, reason?: string) =>
    apiClient.post(`/api/v1/m07/requests/${id}/mark-posted`, { reason }),
  createDelegation: (data: any) => apiClient.post('/api/v1/m07/delegations', data),
  approveDelegation: (id: string) => apiClient.post(`/api/v1/m07/delegations/${id}/approve`, {}),
  revokeDelegation: (id: string, reason: string) =>
    apiClient.post(`/api/v1/m07/delegations/${id}/revoke`, { reason }),
  recordEmergency: (data: any) => apiClient.post('/api/v1/m07/emergencies', data),
  reviewEmergency: (id: string, data: { post_review_status: string; review_notes: string }) =>
    apiClient.post(`/api/v1/m07/emergencies/${id}/review`, data),
};

// M08 – Audit & Security Management API
export const M08AuditSecurityAPI = {
  getDashboard: () => apiClient.get('/api/v1/m08/dashboard'),
  verifyIntegrity: () => apiClient.get('/api/v1/m08/integrity/verify'),
  seedDefaults: () => apiClient.post('/api/v1/m08/defaults/seed', {}),
  recordEvent: (data: any) => apiClient.post('/api/v1/m08/events', data),
  createIncident: (data: any) => apiClient.post('/api/v1/m08/incidents', data),
  updateIncidentStatus: (
    id: string,
    data: { status: string; investigation_notes?: string; resolution_notes?: string },
  ) => apiClient.post(`/api/v1/m08/incidents/${id}/status`, data),
  recordDeviceEvent: (data: any) => apiClient.post('/api/v1/m08/devices/events', data),
  exportEvidence: (data: any) => apiClient.post('/api/v1/m08/exports', data),
  upsertRetentionPolicy: (data: any) => apiClient.post('/api/v1/m08/retention-policies', data),
};

// M09 – Enterprise System Configuration API
export const M09ConfigAPI = {
  getDashboard: () => apiClient.get('/api/v1/m09/dashboard'),
  seedDefaults: () => apiClient.post('/api/v1/m09/defaults/seed', {}),
  resolveEffective: (params: {
    config_key: string;
    mill_id?: string;
    branch_id?: string;
    warehouse_id?: string;
  }) => apiClient.get('/api/v1/m09/effective', { params }),
  createChangeRequest: (data: any) => apiClient.post('/api/v1/m09/changes', data),
  approveChange: (id: string) => apiClient.post(`/api/v1/m09/changes/${id}/approve`, {}),
  rejectChange: (id: string, reason: string) =>
    apiClient.post(`/api/v1/m09/changes/${id}/reject`, { reason }),
  upsertNumbering: (data: any) => apiClient.post('/api/v1/m09/numbering', data),
  previewNumber: (documentType: string, mill_code?: string) =>
    apiClient.get(`/api/v1/m09/numbering/${documentType}/preview`, { params: { mill_code } }),
  convertUom: (data: { from_uom: string; to_uom: string; quantity: number }) =>
    apiClient.post('/api/v1/m09/uom/convert', data),
  upsertIntegration: (data: any) => apiClient.post('/api/v1/m09/integrations', data),
  createBackup: (scope_label?: string) => apiClient.post('/api/v1/m09/backups', { scope_label }),
};

// M10 – Dashboard & Notification Management API
export const M10IntelligenceAPI = {
  getHub: () => apiClient.get('/api/v1/m10/hub'),
  getHealth: () => apiClient.get('/api/v1/m10/health'),
  getMillComparison: () => apiClient.get('/api/v1/m10/mill-comparison'),
  seedDefaults: () => apiClient.post('/api/v1/m10/defaults/seed', {}),
  dispatchNotification: (data: any) => apiClient.post('/api/v1/m10/notifications', data),
  markRead: (id: string) => apiClient.post(`/api/v1/m10/notifications/${id}/read`, {}),
  acknowledge: (id: string) => apiClient.post(`/api/v1/m10/notifications/${id}/acknowledge`, {}),
  markAllRead: () => apiClient.post('/api/v1/m10/notifications/mark-all-read', {}),
  escalate: (id: string) => apiClient.post(`/api/v1/m10/notifications/${id}/escalate`, {}),
  toggleSchedule: (id: string) => apiClient.post(`/api/v1/m10/schedules/${id}/toggle`, {}),
  saveLayout: (data: any) => apiClient.put('/api/v1/m10/layouts', data),
  updatePreferences: (data: any) => apiClient.put('/api/v1/m10/preferences', data),
};

// M11 – Farmer & Farm Enterprise Management API
export const M11FarmerEnterpriseAPI = {
  getDashboard: () => apiClient.get('/api/v1/m11/dashboard'),
  seedSeasons: () => apiClient.post('/api/v1/m11/seasons/seed-defaults', {}),
  createSeason: (data: any) => apiClient.post('/api/v1/m11/seasons', data),
  createCultivation: (data: any) => apiClient.post('/api/v1/m11/cultivations', data),
  recordActualHarvest: (id: string, data: { actual_harvest_kg: number; notes?: string }) =>
    apiClient.post(`/api/v1/m11/cultivations/${id}/actual-harvest`, data),
  addDocument: (data: any) => apiClient.post('/api/v1/m11/documents', data),
  verifyDocument: (id: string) => apiClient.post(`/api/v1/m11/documents/${id}/verify`, {}),
  createAgreement: (data: any) => apiClient.post('/api/v1/m11/agreements', data),
  decideVerification: (id: string, data: { action: string; reason?: string }) =>
    apiClient.post(`/api/v1/m11/farmers/${id}/verify`, data),
  getReadOnlyLedger: (id: string) => apiClient.get(`/api/v1/m11/farmers/${id}/readonly-ledger`),
};

// M12 – Paddy Variety & Pricing Enterprise API
export const M12PricingEnterpriseAPI = {
  getDashboard: () => apiClient.get('/api/v1/m12/dashboard'),
  toggleVarietyStatus: (id: string) =>
    apiClient.post(`/api/v1/m12/varieties/${id}/toggle-status`, {}),
  createGrade: (data: any) => apiClient.post('/api/v1/m12/grades', data),
  createMoistureStandard: (data: any) => apiClient.post('/api/v1/m12/moisture-standards', data),
  createLocationRule: (data: any) => apiClient.post('/api/v1/m12/location-rules', data),
  approveLocationRule: (id: string) =>
    apiClient.post(`/api/v1/m12/location-rules/${id}/approve`, {}),
  createFarmerAgreement: (data: any) => apiClient.post('/api/v1/m12/farmer-agreements', data),
  approveFarmerAgreement: (id: string) =>
    apiClient.post(`/api/v1/m12/farmer-agreements/${id}/approve`, {}),
  simulate: (data: any) => apiClient.post('/api/v1/m12/simulate', data),
};

// M13 – Paddy Procurement Approved Business Rules API
export const M13ProcurementEnterpriseAPI = {
  getDashboard: () => apiClient.get('/api/v1/m13/dashboard'),
  recordWeights: (purchaseId: string, data: any) =>
    apiClient.post(`/api/v1/m13/purchases/${purchaseId}/record-weights`, data),
  decideDiscrepancy: (id: string, data: { decision: string; decision_notes: string }) =>
    apiClient.post(`/api/v1/m13/discrepancies/${id}/decide`, data),
  configurePaymentSchedule: (purchaseId: string, data: any) =>
    apiClient.post(`/api/v1/m13/purchases/${purchaseId}/payment-schedule`, data),
  requestAdvance: (data: any) => apiClient.post('/api/v1/m13/advances', data),
  approveAdvance: (id: string, payment_ref?: string) =>
    apiClient.post(`/api/v1/m13/advances/${id}/approve`, { payment_ref }),
  allocateAdvance: (id: string, data: { purchase_id: string; allocated_amount_lkr: number }) =>
    apiClient.post(`/api/v1/m13/advances/${id}/allocate`, data),
  receiveCustomerMilling: (data: any) =>
    apiClient.post('/api/v1/m13/customer-service-receivings', data),
};

// M14 – Weighbridge & XK315A Hardware Integration API
export const M14WeighbridgeAPI = {
  getDashboard: () => apiClient.get('/api/v1/m14/dashboard'),
  registerConnector: (data: any) => apiClient.post('/api/v1/m14/connectors', data),
  heartbeat: (id: string, status: string, last_error?: string) =>
    apiClient.post(`/api/v1/m14/connectors/${id}/heartbeat`, { status, last_error }),
  recordDiagnosticSample: (data: any) => apiClient.post('/api/v1/m14/diagnostics/sample', data),
  createSession: (data: any) => apiClient.post('/api/v1/m14/sessions', data),
  captureGross: (id: string, data: any) => apiClient.post(`/api/v1/m14/sessions/${id}/capture-gross`, data),
  captureTare: (id: string, data: any) => apiClient.post(`/api/v1/m14/sessions/${id}/capture-tare`, data),
  reweigh: (id: string, reason: string) =>
    apiClient.post(`/api/v1/m14/sessions/${id}/reweigh`, { reason }),
  offlineSync: (data: any) => apiClient.post('/api/v1/m14/offline-sync', data),
  createCalibration: (data: any) => apiClient.post('/api/v1/m14/calibrations', data),
  reprintTicket: (ticketId: string, reason: string) =>
    apiClient.post(`/api/v1/m14/tickets/${ticketId}/reprint`, { reason }),
};

// M15 – Transport & Fleet Management API
export const M15FleetAPI = {
  getDashboard: () => apiClient.get('/api/v1/m15/dashboard'),
  createContractor: (data: any) => apiClient.post('/api/v1/m15/contractors', data),
  updateVehicleCompliance: (id: string, data: any) =>
    apiClient.patch(`/api/v1/m15/vehicles/${id}/compliance`, data),
  updateDriverCompliance: (id: string, data: any) =>
    apiClient.patch(`/api/v1/m15/drivers/${id}/compliance`, data),
  createRequest: (data: any) => apiClient.post('/api/v1/m15/requests', data),
  dispatchTrip: (data: any) => apiClient.post('/api/v1/m15/trips/dispatch', data),
  confirmStop: (stopId: string, data: { actual_qty_kg: number; notes?: string }) =>
    apiClient.post(`/api/v1/m15/stops/${stopId}/confirm`, data),
  recordFuel: (data: any) => apiClient.post('/api/v1/m15/fuel', data),
  createMaintenance: (data: any) => apiClient.post('/api/v1/m15/maintenance', data),
  releaseMaintenance: (id: string, data: { actual_cost_lkr: number; release_notes?: string }) =>
    apiClient.post(`/api/v1/m15/maintenance/${id}/release`, data),
  addTripExpense: (tripId: string, data: any) =>
    apiClient.post(`/api/v1/m15/trips/${tripId}/expenses`, data),
  allocateTripCost: (tripId: string, data: any) =>
    apiClient.post(`/api/v1/m15/trips/${tripId}/allocations`, data),
  closeTrip: (tripId: string, data: { end_odometer_km: number; actual_load_kg?: number; notes?: string }) =>
    apiClient.post(`/api/v1/m15/trips/${tripId}/close`, data),
};
