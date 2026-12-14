import { create } from 'zustand';
import { DashboardAPI, MillAPI } from '../services/endpoints';

export interface Mill {
  id: string;
  company_id: string;
  company_name?: string;
  name: string;
  address: string;
  phone: string;
  status: string;
  gps_latitude?: number | null;
  gps_longitude?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface MillInput {
  company_id: string;
  name: string;
  address?: string;
  phone?: string;
  status?: string;
  gps_latitude?: number;
  gps_longitude?: number;
}

interface MillsState {
  mills: Mill[];
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  total: number;
  fetchMills: (page?: number) => Promise<{ success: boolean; error?: string }>;
  fetchAssignedMills: () => Promise<{ success: boolean; error?: string }>;
  createMill: (data: MillInput) => Promise<{ success: boolean; error?: string }>;
  updateMill: (id: string, data: Partial<MillInput>) => Promise<{ success: boolean; error?: string }>;
  deleteMill: (id: string) => Promise<{ success: boolean; error?: string }>;
  setPage: (page: number) => void;
  clearError: () => void;
}

export const useMillsStore = create<MillsState>((set, get) => ({
  mills: [],
  loading: false,
  error: null,
  page: 1,
  pageSize: 10,
  total: 0,

  fetchMills: async (page = 1) => {
    set({ loading: true, error: null });
    try {
      const response = await MillAPI.listMills();
      const raw: any[] = Array.isArray(response.data) ? response.data : [];
      const mills: Mill[] = raw.map((mill) => ({
        id: mill.id,
        company_id: mill.company_id || mill.company?.id || '',
        company_name: mill.company?.name || '',
        name: mill.name,
        address: mill.address || '',
        phone: mill.phone || '',
        status: mill.status || 'active',
        gps_latitude: mill.gps_latitude ?? null,
        gps_longitude: mill.gps_longitude ?? null,
        createdAt: mill.created_at || '',
        updatedAt: mill.updated_at || '',
      }));
      set({
        mills,
        page,
        total: mills.length,
        loading: false,
      });
      return { success: true };
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch mills';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  fetchAssignedMills: async () => {
    set({ loading: true, error: null });
    try {
      const response = await DashboardAPI.getOperationsOverview();
      const mills: Mill[] = response.data.mills.map((mill) => ({
        id: mill.id,
        company_id: '',
        name: mill.name,
        address: '',
        phone: '',
        status: mill.status,
        createdAt: '',
        updatedAt: '',
      }));
      set({ mills, total: mills.length, loading: false });
      return { success: true };
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || error.message || 'Failed to fetch assigned mills';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  createMill: async (data) => {
    set({ loading: true, error: null });
    try {
      await MillAPI.createMill(data);
      await get().fetchMills(1);
      set({ loading: false });
      return { success: true };
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create mill';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  updateMill: async (id, data) => {
    set({ loading: true, error: null });
    try {
      const { company_id: _ignored, ...updatePayload } = data;
      await MillAPI.updateMill(id, updatePayload);
      await get().fetchMills(get().page);
      set({ loading: false });
      return { success: true };
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update mill';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  deleteMill: async (id) => {
    set({ loading: true, error: null });
    try {
      await MillAPI.deleteMill(id);
      await get().fetchMills(get().page);
      set({ loading: false });
      return { success: true };
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete mill';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  setPage: (page) => {
    set({ page });
    get().fetchMills(page);
  },

  clearError: () => set({ error: null }),
}));
