import { create } from 'zustand';
import {
  EmployeesAPI,
  type Employee,
  type EmployeeDepartment,
  type EmployeeDesignation,
  type EmployeeInput,
} from '../services/endpoints';

interface EmployeeStore {
  employees: Employee[];
  departments: EmployeeDepartment[];
  designations: EmployeeDesignation[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  fetchEmployees: (page?: number) => Promise<void>;
  fetchDepartments: () => Promise<void>;
  fetchDesignations: (departmentId: string) => Promise<void>;
  createEmployee: (data: EmployeeInput) => Promise<{ success: boolean; error?: string }>;
  updateEmployee: (
    id: string,
    data: Partial<EmployeeInput>,
  ) => Promise<{ success: boolean; error?: string }>;
  terminateEmployee: (id: string) => Promise<{ success: boolean; error?: string }>;
  createDepartment: (name: string) => Promise<{ success: boolean; error?: string }>;
  createDesignation: (
    departmentId: string,
    name: string,
  ) => Promise<{ success: boolean; error?: string }>;
  clearError: () => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = error.response as { data?: { message?: string | string[] } } | undefined;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (message) return message;
  }
  return error instanceof Error ? error.message : fallback;
}

export const useEmployeeStore = create<EmployeeStore>((set, get) => ({
  employees: [],
  departments: [],
  designations: [],
  loading: false,
  error: null,
  page: 1,
  limit: 10,
  total: 0,

  fetchEmployees: async (page = 1) => {
    set({ loading: true, error: null });
    try {
      const response = await EmployeesAPI.listEmployees(page, 10);
      set({
        employees: response.data.data,
        total: response.data.total,
        page,
        loading: false,
      });
    } catch (error) {
      set({ error: getErrorMessage(error, 'Failed to fetch employees'), loading: false });
    }
  },

  fetchDepartments: async () => {
    set({ error: null });
    try {
      const response = await EmployeesAPI.listDepartments();
      set({ departments: response.data });
    } catch (error) {
      set({ error: getErrorMessage(error, 'Failed to fetch departments') });
    }
  },

  fetchDesignations: async (departmentId: string) => {
    set({ error: null });
    try {
      const response = await EmployeesAPI.listDesignations(departmentId);
      set({ designations: response.data });
    } catch (error) {
      set({ error: getErrorMessage(error, 'Failed to fetch designations') });
    }
  },

  createEmployee: async (data: EmployeeInput) => {
    set({ loading: true, error: null });
    try {
      await EmployeesAPI.createEmployee(data);
      await get().fetchEmployees(1);
      return { success: true };
    } catch (error) {
      const errorMsg = getErrorMessage(error, 'Failed to create employee');
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  updateEmployee: async (id: string, data: Partial<EmployeeInput>) => {
    set({ loading: true, error: null });
    try {
      await EmployeesAPI.updateEmployee(id, data);
      await get().fetchEmployees(get().page);
      return { success: true };
    } catch (error) {
      const errorMsg = getErrorMessage(error, 'Failed to update employee');
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  terminateEmployee: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await EmployeesAPI.terminateEmployee(id);
      await get().fetchEmployees(get().page);
      return { success: true };
    } catch (error) {
      const errorMsg = getErrorMessage(error, 'Failed to terminate employee');
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  createDepartment: async (name: string) => {
    try {
      const response = await EmployeesAPI.createDepartment({ name });
      set((state) => ({
        departments: [...state.departments, response.data].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      }));
      return { success: true };
    } catch (error) {
      const errorMsg = getErrorMessage(error, 'Failed to create department');
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    }
  },

  createDesignation: async (departmentId: string, name: string) => {
    try {
      const response = await EmployeesAPI.createDesignation(departmentId, { name });
      set((state) => ({
        designations: [...state.designations, response.data].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      }));
      return { success: true };
    } catch (error) {
      const errorMsg = getErrorMessage(error, 'Failed to create designation');
      set({ error: errorMsg });
      return { success: false, error: errorMsg };
    }
  },

  clearError: () => set({ error: null }),
}));
