'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { forgetKeptAnswers, installClientFetch, onSessionEnded } from '@/lib/clientFetch';
import { forgetKeptState } from '@/hooks/useKeptState';
import { forgetViewAs } from '@/lib/viewAs';

export interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
  anweshaId?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, callbackUrl?: string) => Promise<void>;
  logout: () => Promise<void>;
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOGIN_MESSAGES: Record<string, string> = {
  ACCOUNT_LOCKED: 'This account is locked. Ask a Super Admin to unlock it.',
  EMAIL_NOT_VERIFIED: 'Verify your email address first, then sign in.',
  ACCESS_DENIED: 'This account cannot use the admin portal.',
  INVALID_CREDENTIALS: 'The email or password is not correct.',
  SERVER_UNAVAILABLE: 'The sign-in server cannot be reached. Try again in a minute.',
};

/* The theme lives on <html>, set by a small script in the layout before the first paint. */
const themeListeners = new Set<() => void>();
const subscribeTheme = (listener: () => void) => {
  themeListeners.add(listener);
  return () => { themeListeners.delete(listener); };
};
const readTheme = () => document.documentElement.classList.contains('dark');

// Before any page asks for data
installClientFetch();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const signedIn = status === 'authenticated';
  const isDarkMode = useSyncExternalStore(subscribeTheme, readTheme, () => false);

  useEffect(() => {
    if (!signedIn) return;
    let told = false;
    return onSessionEnded(() => {
      if (told) return;
      told = true;
      toast.error('Your session has ended. Sign in again.');
      void signOut({ redirect: true, callbackUrl: '/login' });
    });
  }, [signedIn]);

  const toggleTheme = useCallback(() => {
    const dark = !readTheme();
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* private window */ }
    themeListeners.forEach((listener) => listener());
  }, []);

  const login = useCallback(async (email: string, password: string, callbackUrl = '/admin') => {
    const result = await signIn('credentials', { email, password, redirect: false });
    if (result?.error) {
      // `error` is only the kind of failure; our own reason is in `code`
      throw new Error(LOGIN_MESSAGES[result.code || ''] || LOGIN_MESSAGES[result.error] || 'Sign-in failed. Try again.');
    }
    forgetKeptAnswers();
    forgetKeptState();
    forgetViewAs();
    router.replace(callbackUrl);
    router.refresh();
  }, [router]);

  const logout = useCallback(async () => {
    forgetKeptAnswers();
    forgetKeptState();
    forgetViewAs();
    await signOut({ redirect: true, callbackUrl: '/login' });
  }, []);

  const value = useMemo<AuthContextType>(() => ({
    user: session
      ? {
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.name ?? undefined,
          role: session.user.role,
          anweshaId: session.user.anweshaId,
        }
      : null,
    isAuthenticated: !!session,
    isLoading: status === 'loading',
    login,
    logout,
    isDarkMode,
    toggleTheme,
  }), [session, status, login, logout, isDarkMode, toggleTheme]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
