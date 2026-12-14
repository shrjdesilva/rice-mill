import { create } from 'zustand';
import { authService } from '../services/authService';
import type { AuthResponse } from '../types/auth';

export interface AuthStore {
  user: AuthResponse | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, firstName: string, lastName: string, companyId: string) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
  hasRole: (roleName: string) => boolean;
  hasPermission: (module: string, action: string) => boolean;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isAuthenticated: authService.isAuthenticated(),
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = await authService.login({ email, password });
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  register: async (email: string, password: string, firstName: string, lastName: string, companyId: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = await authService.register({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        company_id: companyId,
      });
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
      set({ user: null, isAuthenticated: false, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loadUser: async () => {
    if (!authService.isAuthenticated()) {
      set({ user: null, isAuthenticated: false });
      return;
    }

    set({ isLoading: true });
    try {
      const user = await authService.getCurrentUser();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),

  hasRole: (roleName: string) => {
    const { user } = get();
    return user ? user.roles.some((r) => r.name === roleName) : false;
  },

  hasPermission: (module: string, action: string) => {
    const { user } = get();
    return Boolean(
      user?.roles.some((role) =>
        role.permissions?.some(
          (permission) => permission.module === module && permission.action === action,
        ),
      ),
    );
  },
}));
