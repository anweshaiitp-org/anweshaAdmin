'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fallbackPermissions, holds, SUPER_ADMIN, type Permission } from '@/lib/access';
import { useAuth } from './AuthContext';

interface AccessContextType {
  /** False until the backend has said what this person may do. */
  isCertain: boolean;
  role: string;
  isSuperAdmin: boolean;
  /** True when any one of these permissions is held. */
  can: (permission?: Permission | Permission[]) => boolean;
}

const AccessContext = createContext<AccessContextType | undefined>(undefined);

interface Known { for: string; role: string; permissions: Permission[] }

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id || '';
  const [known, setKnown] = useState<Known | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const load = async () => {
      try {
        const response = await fetch('/api/admin/me');
        const body = await response.json();
        if (active && response.ok && Array.isArray(body?.data?.permissions)) {
          setKnown({ for: userId, role: String(body.data.role || ''), permissions: body.data.permissions });
          return;
        }
      } catch { /* the usual access of the role stays in use */ }
      if (active) setKnown((previous) => previous || { for: userId, role: '', permissions: [] });
    };
    void load();
    // A role can be changed while the portal stays open
    const onFocus = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [userId]);

  const mine = known && known.for === userId ? known : null;
  const role = mine?.role || user?.role || '';
  const permissions = useMemo(
    () => (mine && mine.role ? mine.permissions : fallbackPermissions(user?.role)),
    [mine, user?.role]
  );
  const can = useCallback((wanted?: Permission | Permission[]) => holds(permissions, wanted), [permissions]);
  const value = useMemo(
    () => ({ isCertain: !!mine, role, isSuperAdmin: role === SUPER_ADMIN, can }),
    [mine, role, can]
  );
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess() {
  const context = useContext(AccessContext);
  if (!context) throw new Error('useAccess must be used within AccessProvider');
  return context;
}
