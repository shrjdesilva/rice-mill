import { create } from 'zustand';
import { DashboardAPI, MillAPI } from '../services/endpoints';

export interface Mill {
  id: string;
  name: string;
  location: string;
  capacity: number;
  manager: string;
  status: string;
  createdAt: string;
  updatedAt: string;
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
  createMill: (data: Omit<Mill, 'id' | 'createdAt' | 'updatedAt'>) => Promise<{ success: boolean; error?: string }>;
  updateMill: (id: string, data: Partial<Mill>) => Promise<{ success: boolean; error?: string }>;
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
      const mills: Mill[] = response.data.map((mill) => ({
        id: mill.id,
        name: mill.name,
        status: mill.status,
        location: mill.address || '',
        capacity: 0,
        manager: '',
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
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch mills';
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
        name: mill.name,
        status: mill.status,
        location: '',
        capacity: 0,
        manager: '',
        createdAt: '',
        updatedAt: '',
      }));
      set({ mills, total: mills.length, loading: false });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch assigned mills';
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
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create mill';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  updateMill: async (id, data) => {
    set({ loading: true, error: null });
    try {
      await MillAPI.updateMill(id, data);
      await get().fetchMills(get().page);
      set({ loading: false });
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update mill';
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
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete mill';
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
