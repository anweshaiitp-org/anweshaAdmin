'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { fallbackPermissions, holds, SUPER_ADMIN, type Permission } from '@/lib/access';
import { cleanRole, readViewAs } from '@/lib/viewAs';
import { useAuth } from './AuthContext';

interface AccessContextType {
  /** False until the backend has said what this person may do. */
  isCertain: boolean;
  role: string;
  isSuperAdmin: boolean;
  /** The role a Super Admin is looking as, or an empty text. Everything else here then describes that role. */
  viewAs: string;
  /** True when any one of these permissions is held. */
  can: (permission?: Permission | Permission[]) => boolean;
}

const AccessContext = createContext<AccessContextType | undefined>(undefined);

const never = () => () => undefined;

interface Known { for: string; role: string; permissions: Permission[] }

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id || '';
  const viewAs = useSyncExternalStore(never, readViewAs, () => '');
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
  // Until the access of the other role is known, nothing is shown rather than too much
  const fits = !viewAs || cleanRole(mine?.role) === viewAs;
  const role = viewAs || mine?.role || user?.role || '';
  const permissions = useMemo(
    () => (!fits ? [] : mine && mine.role ? mine.permissions : fallbackPermissions(user?.role)),
    [fits, mine, user?.role]
  );
  const can = useCallback((wanted?: Permission | Permission[]) => holds(permissions, wanted), [permissions]);
  const value = useMemo(
    () => ({ isCertain: !!mine, role, isSuperAdmin: role === SUPER_ADMIN, viewAs, can }),
    [mine, role, viewAs, can]
  );
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess() {
  const context = useContext(AccessContext);
  if (!context) throw new Error('useAccess must be used within AccessProvider');
  return context;
}
