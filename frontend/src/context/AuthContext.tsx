import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearSession, SESSION_CHANGED } from '../services/session';
import type { User } from '../types';

export function getStoredUser(): User | null {
  const stored = sessionStorage.getItem('user');
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (parsed && typeof parsed === 'object') {
      return parsed as User;
    }
  } catch {
    // Corrupted sessionStorage entry; clear session state below.
  }
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('token');
  return null;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() =>
    sessionStorage.getItem('token') ? getStoredUser() : null
  );

  useEffect(() => {
    const updateSession = () => {
      const nextToken = sessionStorage.getItem('token');
      const nextUser = nextToken ? getStoredUser() : null;
      setToken(nextToken);
      setUser(nextUser);
      if (!nextToken) queryClient.clear();
    };
    window.addEventListener(SESSION_CHANGED, updateSession);
    return () => window.removeEventListener(SESSION_CHANGED, updateSession);
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, token, logout: clearSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context) return context;
  const token = sessionStorage.getItem('token');
  return {
    user: token ? getStoredUser() : null,
    token,
    logout: clearSession,
  };
}
