import { create } from 'zustand';
import { CompanyAPI } from '../services/endpoints';

interface Company {
  id: string;
  name: string;
  registration_number?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  created_at?: string;
}

interface CompanyStore {
  companies: Company[];
  currentCompany: Company | null;
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  
  // Actions
  fetchCompanies: (page?: number) => Promise<void>;
  getCompany: (id: string) => Promise<void>;
  createCompany: (data: Partial<Company>) => Promise<{ success: boolean; error?: string }>;
  updateCompany: (id: string, data: Partial<Company>) => Promise<{ success: boolean; error?: string }>;
  deleteCompany: (id: string) => Promise<{ success: boolean; error?: string }>;
  clearError: () => void;
  setCurrentCompany: (company: Company | null) => void;
}

export const useCompanyStore = create<CompanyStore>((set, get) => ({
  companies: [],
  currentCompany: null,
  loading: false,
  error: null,
  page: 1,
  limit: 10,
  total: 0,

  fetchCompanies: async (page = 1) => {
    set({ loading: true, error: null });
    try {
      const response = await CompanyAPI.listCompanies(page, 10);
      const companiesList = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];
      const totalCount = Array.isArray(response.data)
        ? response.data.length
        : response.data?.total || companiesList.length;
      set({
        companies: companiesList,
        total: totalCount,
        page,
        loading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || error.message || 'Failed to fetch companies',
        loading: false,
      });
    }
  },

  getCompany: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const response = await CompanyAPI.getCompany(id);
      set({
        currentCompany: response.data,
        loading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || error.message || 'Failed to fetch company',
        loading: false,
      });
    }
  },

  createCompany: async (data: Partial<Company>) => {
    set({ loading: true, error: null });
    try {
      await CompanyAPI.createCompany(data);
      await get().fetchCompanies(1);
      return { success: true };
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to create company';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  updateCompany: async (id: string, data: Partial<Company>) => {
    set({ loading: true, error: null });
    try {
      await CompanyAPI.updateCompany(id, data);
      await get().fetchCompanies(get().page);
      return { success: true };
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update company';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  deleteCompany: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await CompanyAPI.deleteCompany(id);
      await get().fetchCompanies(1);
      return { success: true };
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to delete company';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  clearError: () => set({ error: null }),

  setCurrentCompany: (company: Company | null) => set({ currentCompany: company }),
}));
