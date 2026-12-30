'use client';

import { useState } from 'react';
import { FiChevronRight, FiEye } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { useCaResource } from '@/hooks/useCaResource';
import { SUPER_ADMIN } from '@/lib/access';
import { roleName, STAFF_ROLES } from '@/lib/roleNames';
import { fetchRoles, type RoleRecord } from '@/lib/roleService';
import { startViewAs, stopViewAs } from '@/lib/viewAs';
import Badge from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import { ErrorState, TableSkeleton } from '@/components/ui/States';

const rank = (role: RoleRecord) => { const at = STAFF_ROLES.findIndex((item) => item.value === role.role_id); return at < 0 ? STAFF_ROLES.length : at; };

/** Participants never enter the portal, and a Super Admin sees their own view already. */
export const canViewAs = (roleId: string) => roleId !== SUPER_ADMIN && roleId !== 'USER';

export function ViewAsDialog({ onClose }: { onClose: () => void }) {
  const { viewAs } = useAccess();
  const roles = useCaResource<RoleRecord[]>('view-as-roles', fetchRoles, []);
  const list = roles.data.filter((role) => canViewAs(role.role_id)).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  return (
    <Dialog title="View as a role" description="See the menu, pages and buttons this role has. Nothing can be changed while you look." onClose={onClose}>
      {roles.error ? <ErrorState message={roles.error} onRetry={roles.reload} compact /> : roles.loading ? <TableSkeleton rows={5} /> : (
        <ul className="-mx-2">
          {list.map((role) => (
            <li key={role.role_id}>
              <button type="button" disabled={role.role_id === viewAs} onClick={() => startViewAs(role.role_id)} className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-2 disabled:cursor-default disabled:hover:bg-transparent">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold">{role.name}{!role.is_system && <Badge tone="brand">Custom</Badge>}{role.role_id === viewAs && <Badge tone="good">Now</Badge>}</span>
                  <span className="block text-xs text-ink-3">{STAFF_ROLES.find((item) => item.value === role.role_id)?.desc || role.description}</span>
                </span>
                {role.role_id !== viewAs && <FiChevronRight size={16} aria-hidden className="shrink-0 text-ink-3" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

/** Stays on every page while a Super Admin looks as another role. */
export function ViewAsBar() {
  const { viewAs } = useAccess();
  const [choosing, setChoosing] = useState(false);
  if (!viewAs) return null;
  const action = 'h-9 shrink-0 rounded-lg px-2.5 font-semibold hover:bg-black/10';
  return (
    <div role="status" data-notice className="flex min-h-11 items-center gap-2 bg-amber-300 px-3 text-sm font-medium text-amber-950 sm:px-8">
      <FiEye size={16} aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1 py-1.5">Viewing as {roleName(viewAs)}<span className="hidden sm:inline">. You can look, but not change anything.</span></span>
      <button type="button" onClick={() => setChoosing(true)} className={action}>Change role</button>
      <button type="button" onClick={stopViewAs} className={action}>Exit</button>
      {choosing && <ViewAsDialog onClose={() => setChoosing(false)} />}
    </div>
  );
}
