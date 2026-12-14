import { create } from 'zustand';
import { RolesAPI } from '../services/endpoints';

export interface Permission {
  id: string;
  module: string;
  action: string;
  description?: string | null;
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  type: 'admin' | 'user' | 'custom';
  is_system_role: boolean;
  company_id: string;
  status: string;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
}

export interface RoleFormValues {
  name: string;
  description: string;
  permission_ids: string[];
}

export interface CreateRoleValues extends RoleFormValues {
  company_id: string;
}

interface RolesState {
  roles: Role[];
  permissions: Permission[];
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  total: number;
  fetchRoles: (page?: number) => Promise<{ success: boolean; error?: string }>;
  fetchPermissions: () => Promise<{ success: boolean; error?: string }>;
  createRole: (data: CreateRoleValues) => Promise<{ success: boolean; error?: string }>;
  updateRole: (id: string, data: RoleFormValues) => Promise<{ success: boolean; error?: string }>;
  deleteRole: (id: string) => Promise<{ success: boolean; error?: string }>;
  assignPermissions: (roleId: string, permissionIds: string[]) => Promise<{ success: boolean; error?: string }>;
  setPage: (page: number) => void;
  clearError: () => void;
}

export const useRolesStore = create<RolesState>((set, get) => ({
  roles: [],
  permissions: [],
  loading: false,
  error: null,
  page: 1,
  pageSize: 10,
  total: 0,

  fetchRoles: async (page = 1) => {
    set({ loading: true, error: null });
    try {
      const response = await RolesAPI.listRoles(page, get().pageSize);
      const rawRoles = Array.isArray(response.data)
        ? response.data
        : response.data.data || [];
      set({
        roles: rawRoles.map((role: Record<string, any>) => ({
          ...role,
          type: role.is_system_role ? 'admin' : 'custom',
          createdAt: role.created_at,
          updatedAt: role.updated_at,
        })),
        page,
        total: response.data.total || rawRoles.length,
        loading: false,
      });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch roles';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  fetchPermissions: async () => {
    set({ loading: true, error: null });
    try {
      const response = await RolesAPI.listPermissions();
      set({
        permissions: Array.isArray(response.data)
          ? response.data
          : response.data.data || [],
        loading: false,
      });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch permissions';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  createRole: async (data) => {
    set({ loading: true, error: null });
    try {
      await RolesAPI.createRole(data);
      await get().fetchRoles(1);
      set({ loading: false });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create role';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  updateRole: async (id, data) => {
    set({ loading: true, error: null });
    try {
      await RolesAPI.updateRole(id, data);
      await get().fetchRoles(get().page);
      set({ loading: false });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update role';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  deleteRole: async (id) => {
    set({ loading: true, error: null });
    try {
      await RolesAPI.deleteRole(id);
      await get().fetchRoles(get().page);
      set({ loading: false });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete role';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  assignPermissions: async (roleId, permissionIds) => {
    set({ loading: true, error: null });
    try {
      await RolesAPI.assignPermissions(roleId, permissionIds);
      await get().fetchRoles(get().page);
      set({ loading: false });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to assign permissions';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  setPage: (page) => {
    set({ page });
    get().fetchRoles(page);
  },

  clearError: () => set({ error: null }),
}));
