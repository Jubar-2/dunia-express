"use client";

import { create } from "zustand";
import {
  fetchCurrentUser,
  loginAdmin,
  logoutAdmin,
  type AuthenticatedUser,
} from "@/app/auth/_api/auth.api";

export interface AdminAuthStoreState {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isChecking: boolean;
  setUser: (user: AuthenticatedUser) => void;
  clearAuth: () => void;
  checkAuth: (signal?: AbortSignal) => Promise<boolean>;
  login: (email: string, password: string) => Promise<AuthenticatedUser>;
  logout: () => Promise<void>;
}

export const useAdminAuthStore = create<AdminAuthStoreState>()((set) => ({
  user: null,
  isAuthenticated: false,
  isChecking: true,

  setUser: (user) =>
    set({
      user,
      isAuthenticated: true,
      isChecking: false,
    }),

  clearAuth: () =>
    set({
      user: null,
      isAuthenticated: false,
      isChecking: false,
    }),

  checkAuth: async (signal) => {
    set({ isChecking: true });
    try {
      const user = await fetchCurrentUser(signal);
      if (signal?.aborted) {
        return false;
      }
      set({
        user,
        isAuthenticated: true,
        isChecking: false,
      });
      return true;
    } catch {
      if (signal?.aborted) {
        return false;
      }
      set({
        user: null,
        isAuthenticated: false,
        isChecking: false,
      });
      return false;
    }
  },

  login: async (email, password) => {
    const response = await loginAdmin(email, password);
    set({
      user: response.user,
      isAuthenticated: true,
      isChecking: false,
    });
    return response.user;
  },

  logout: async () => {
    try {
      await logoutAdmin();
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        isChecking: false,
      });
    }
  },
}));
