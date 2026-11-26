import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { DonorProfile, UserAccount } from '../types/blood';

interface AuthState {
  token: string | null;
  user: UserAccount | null;
  donorProfile: DonorProfile | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  unreadNotifications: number;
  setSession: (token: string, user: UserAccount, donorProfile: DonorProfile | null) => void;
  updateUser: (user: UserAccount) => void;
  updateDonorProfile: (profile: DonorProfile) => void;
  refreshNotifications: () => Promise<void>;
  setUnreadNotifications: React.Dispatch<React.SetStateAction<number>>;
  logout: () => void;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Held strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authState, setAuthState] = useState<AuthState>({
    token: null,
    user: null,
    donorProfile: null,
  });
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const setSession = useCallback(
    (token: string, user: UserAccount, donorProfile: DonorProfile | null) => {
      setAuthState({ token, user, donorProfile });
    },
    []
  );

  const updateUser = useCallback((user: UserAccount) => {
    setAuthState((prev) => ({ ...prev, user }));
  }, []);

  const updateDonorProfile = useCallback((donorProfile: DonorProfile) => {
    setAuthState((prev) => ({ ...prev, donorProfile }));
  }, []);

  const logout = useCallback(() => {
    setAuthState({ token: null, user: null, donorProfile: null });
    setUnreadNotifications(0);
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (authState.token) {
        headers.set('Authorization', `Bearer ${authState.token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          typeof (data as { error?: unknown }).error === 'string'
            ? (data as { error: string }).error
            : `Request failed (${res.status})`;
        throw new Error(message);
      }
      return data as T;
    },
    [authState.token]
  );

  const refreshNotifications = useCallback(async () => {
    if (!authState.token) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await apiFetch<{ unreadCount: number }>('/api/notifications');
      setUnreadNotifications(data.unreadCount ?? 0);
    } catch {
      // Ignore transient polling errors
    }
  }, [authState.token, apiFetch]);

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        isAuthenticated: Boolean(authState.token && authState.user),
        unreadNotifications,
        setSession,
        updateUser,
        updateDonorProfile,
        refreshNotifications,
        setUnreadNotifications,
        logout,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
