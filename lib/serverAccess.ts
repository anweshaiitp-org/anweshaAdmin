import 'server-only';
import { fallbackPermissions, SUPER_ADMIN, type Permission } from './access';

export interface AccessInfo {
  role: string;
  permissions: Permission[];
}

/** Asks the backend what this person may do right now. */
export const loadAccess = async (token: string | undefined, sessionRole: string): Promise<AccessInfo> => {
  const fallback = { role: sessionRole, permissions: fallbackPermissions(sessionRole) };
  if (!token) return fallback;
  try {
    const response = await fetch(`${(process.env.BACKEND_URL || '').trim()}/admin/permissions?scope=me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return fallback;
    const { data } = await response.json();
    // A backend without this question answers with the whole list instead of an account
    if (!data || Array.isArray(data) || !Array.isArray(data.permissions)) return fallback;
    const role = String(data.role || sessionRole);
    return { role, permissions: role === SUPER_ADMIN ? ['*'] : data.permissions };
  } catch {
    return fallback;
  }
};
