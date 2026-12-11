import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { loginUser, registerUser, type LoginPayload, type RegisterPayload } from '../api/auth';
import { setAuthToken, setOnUnauthorized } from '../api/client';
import type { UserProfile } from '../types/api';

const STORAGE_KEY = 'stagepass_auth';

interface StoredAuth {
  token: string;
  user: UserProfile;
}

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (typeof parsed.token === 'string' && parsed.user?.id && parsed.user?.role) {
      setAuthToken(parsed.token);
      return { token: parsed.token, user: parsed.user };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({
  children,
  onSessionExpired,
}: {
  children: ReactNode;
  onSessionExpired?: () => void;
}) {
  const [session, setSession] = useState<StoredAuth | null>(() => readStoredAuth());

  const logout = useCallback(() => {
    setAuthToken(null);
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  useEffect(() => {
    setAuthToken(session?.token ?? null);
  }, [session]);

  useEffect(() => {
    setOnUnauthorized(() => {
      logout();
      onSessionExpired?.();
    });
    return () => setOnUnauthorized(null);
  }, [logout, onSessionExpired]);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await loginUser(payload);
    const next: StoredAuth = { token: res.token, user: res.user };
    setAuthToken(res.token);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    await registerUser(payload);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        isAuthenticated: Boolean(session?.token),
        isAdmin: session?.user.role === 'ADMIN',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
