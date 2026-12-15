import { create } from 'zustand';
import { api } from '../services/api';
import type { IUser, RegisterInput } from '@streamvault/shared';

interface AuthState {
  user: IUser | null;
  token: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterInput) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setUser: (user: IUser) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('streamflow_access_token'),
  isLoading: false,
  isInitialized: false,

  login: async (identifier: string, password: string) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ user: IUser; accessToken: string }>('/auth/login', {
        email: identifier.trim(),
        password,
      });

      const { user, accessToken } = res.data;
      localStorage.setItem('streamflow_access_token', accessToken);
      set({ user, token: accessToken, isLoading: false });
      return { success: true };
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        (err.response?.status === 401 ? 'Invalid email/username or password' : 'Login failed. Please check your connection.');
      set({ isLoading: false });
      return { success: false, error: errorMsg };
    }
  },

  register: async (data: RegisterInput) => {
    set({ isLoading: true });
    try {
      const res = await api.post<{ user: IUser; accessToken: string }>('/auth/register', data);
      const { user, accessToken } = res.data;
      localStorage.setItem('streamflow_access_token', accessToken);
      set({ user, token: accessToken, isLoading: false });
      return { success: true };
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        (err.response?.status === 409 ? 'A user with this email or username already exists' : 'Registration failed. Please try again.');
      set({ isLoading: false });
      return { success: false, error: errorMsg };
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      
    } finally {
      localStorage.removeItem('streamflow_access_token');
      set({ user: null, token: null });
    }
  },

  checkAuth: async () => {
    try {
      
      const res = await api.post<{ user: IUser; accessToken: string }>('/auth/refresh');
      const { user, accessToken } = res.data;
      localStorage.setItem('streamflow_access_token', accessToken);
      set({ user, token: accessToken, isInitialized: true });
    } catch {
      
      const existingToken = localStorage.getItem('streamflow_access_token');
      if (existingToken) {
        try {
          const res = await api.get<{ user: IUser }>('/auth/me');
          set({ user: res.data.user, token: existingToken, isInitialized: true });
          return;
        } catch {
          localStorage.removeItem('streamflow_access_token');
        }
      }
      set({ user: null, token: null, isInitialized: true });
    }
  },

  setUser: (user: IUser) => {
    set({ user });
  },
}));
