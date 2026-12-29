import type { Permission } from './access';

export interface RoleRecord { role_id: string; name: string; description: string; permissions: Permission[]; is_system?: boolean; updated_at?: string }

export interface PersonAccess {
  user_id: string;
  name: string;
  email: string;
  anwesha_id?: string;
  role: string;
  role_permissions: Permission[];
  custom_permissions: Permission[];
  denied_permissions: Permission[];
}

async function call<T>(url: string, fallback: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.success === false) throw new Error(data?.message || fallback);
  return data as T;
}

const tidy = (role: RoleRecord & { id?: string }): RoleRecord => ({ ...role, role_id: role.role_id || role.id || '', permissions: role.permissions || [], description: role.description || '' });
const ROLES = '/api/admin/roles';
const roleUrl = (id: string) => `${ROLES}/${encodeURIComponent(id)}`;
const personUrl = (id: string) => `/api/admin/users/${encodeURIComponent(id)}/permissions`;

export const fetchRoles = async () => (await call<{ data: RoleRecord[] }>(ROLES, 'The roles could not be loaded.')).data.map(tidy);
export const fetchRole = async (id: string) => tidy((await call<{ data: RoleRecord }>(roleUrl(id), 'The role could not be loaded.')).data);
export const createRole = (role: Omit<RoleRecord, 'is_system' | 'updated_at'>) => call(ROLES, 'The role could not be created.', 'POST', role);
export const updateRole = (id: string, role: Pick<RoleRecord, 'name' | 'description' | 'permissions'>) => call(roleUrl(id), 'The role could not be saved.', 'PUT', role);
export const deleteRole = (id: string) => call(roleUrl(id), 'The role could not be deleted.', 'DELETE');

/** Everything that can be given to a role or a person. */
export const fetchPermissionCatalogue = async () => {
  const { data } = await call<{ data: Permission[] }>('/api/admin/permissions', 'The list of permissions could not be loaded.');
  if (!Array.isArray(data) || data.length === 0) throw new Error('The server sent an empty list of permissions.');
  return data;
};

export const fetchPersonAccess = async (id: string) => (await call<{ data: PersonAccess }>(personUrl(id), 'The access of this person could not be loaded.')).data;
export const savePersonAccess = (id: string, custom_permissions: Permission[], denied_permissions: Permission[]) =>
  call(personUrl(id), 'The access could not be saved.', 'POST', { custom_permissions, denied_permissions });
