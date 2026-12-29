import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiError, clearAuthToken, getMe, readAuthToken, saveAuthToken, type ApiUser } from './api';

type SessionStatus = 'checking' | 'ready' | 'error';
type AuthSessionValue = {
  user: ApiUser | null;
  status: SessionStatus;
  error: string;
  restoreSession: () => Promise<void>;
  acceptLogin: (token: string, user: ApiUser) => Promise<void>;
  updateUser: (user: ApiUser) => void;
  clearSession: () => Promise<void>;
};

const AuthSessionContext = createContext<AuthSessionValue | null>(null);

function tokenExpiry(token: string): number | null {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart || typeof globalThis.atob !== 'function') return null;
    const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(globalThis.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
    return Number.isFinite(payload.exp) ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>('checking');
  const [error, setError] = useState('');
  const restoreRequest = useRef<Promise<void> | null>(null);
  const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenRef = useRef<string | null>(null);
  const lastAppState = useRef(AppState.currentState);

  const clearSession = useCallback(async () => {
    tokenRef.current = null;
    if (expiryTimer.current) clearTimeout(expiryTimer.current);
    expiryTimer.current = null;
    setUser(null);
    setError('');
    setStatus('ready');
    await clearAuthToken();
  }, []);

  const setAuthenticatedUser = useCallback((token: string, nextUser: ApiUser) => {
    tokenRef.current = token;
    setUser(nextUser);
    setError('');
    setStatus('ready');
  }, []);

  const scheduleExpiry = useCallback((token: string) => {
    if (expiryTimer.current) clearTimeout(expiryTimer.current);
    const expiresAt = tokenExpiry(token);
    if (expiresAt === null) return;
    const delay = expiresAt - Date.now();
    if (delay <= 0) {
      void clearSession();
      return;
    }
    expiryTimer.current = setTimeout(() => { void clearSession(); }, delay);
  }, [clearSession]);

  const restoreSession = useCallback(() => {
    if (restoreRequest.current) return restoreRequest.current;
    setStatus('checking');
    setError('');
    const request = (async () => {
      try {
        const token = await readAuthToken();
        if (!token) {
          tokenRef.current = null;
          setUser(null);
          setStatus('ready');
          return;
        }
        const response = await getMe(token);
        if (!response.user || !['OWNER', 'TENANT', 'ADMIN'].includes(response.user.role)) {
          await clearSession();
          return;
        }
        setAuthenticatedUser(token, response.user);
        scheduleExpiry(token);
      } catch (restoreError) {
        if (restoreError instanceof ApiError && (restoreError.status === 401 || restoreError.status === 403)) {
          await clearSession();
          return;
        }
        setError(restoreError instanceof Error ? restoreError.message : 'Could not verify your saved session.');
        setStatus('error');
      }
    })();
    restoreRequest.current = request.finally(() => { restoreRequest.current = null; });
    return restoreRequest.current;
  }, [clearSession, scheduleExpiry, setAuthenticatedUser]);

  const acceptLogin = useCallback(async (token: string, nextUser: ApiUser) => {
    await saveAuthToken(token);
    setAuthenticatedUser(token, nextUser);
    scheduleExpiry(token);
  }, [scheduleExpiry, setAuthenticatedUser]);

  const updateUser = useCallback((nextUser: ApiUser) => {
    setUser((current) => current?.id === nextUser.id ? nextUser : current);
  }, []);

  useEffect(() => { void restoreSession(); }, [restoreSession]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (lastAppState.current !== 'active' && nextState === 'active' && tokenRef.current) void restoreSession();
      lastAppState.current = nextState;
    });
    return () => subscription.remove();
  }, [restoreSession]);

  const value = useMemo(() => ({ user, status, error, restoreSession, acceptLogin, updateUser, clearSession }), [user, status, error, restoreSession, acceptLogin, updateUser, clearSession]);
  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const context = useContext(AuthSessionContext);
  if (!context) throw new Error('useAuthSession must be used inside AuthSessionProvider.');
  return context;
}
