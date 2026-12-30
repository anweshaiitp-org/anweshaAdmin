'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiEye, FiPlus } from 'react-icons/fi';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchPermissionCatalogue, fetchRoles, type RoleRecord } from '@/lib/roleService';
import { groupPermissions, permissionLabel, type Permission } from '@/lib/access';
import { errorText } from '@/lib/format';
import { canViewAs } from '@/components/shell/ViewAs';
import { useAccess } from '@/context/AccessContext';
import { startViewAs } from '@/lib/viewAs';
import Badge from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';

/** What a role really holds: "payments:*" stands for every payment permission there is. */
const heldBy = (role: RoleRecord, catalogue: Permission[]): Permission[] => [...new Set(role.permissions.flatMap((item) => {
  const covered = item.endsWith(':*') ? catalogue.filter((other) => other.startsWith(item.slice(0, -1))) : [];
  return covered.length > 0 ? covered : [item];
}))];

export default function RolesPage() {
  const router = useRouter();
  const { isSuperAdmin } = useAccess();
  const [search, setSearch] = useUrlState('q', '');
  const [roles, setRoles] = useState<RoleRecord[] | null>(null);
  const [catalogue, setCatalogue] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Without the catalogue the list still works, only without "of how many"
      const [list, all] = await Promise.all([fetchRoles(), fetchPermissionCatalogue().catch(() => [])]);
      setRoles(list);
      setCatalogue(all.filter((item) => !item.endsWith('*')));
    } catch (err) {
      setError(errorText(err, 'The roles could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const available = groupPermissions(catalogue);
  const text = search.trim().toLowerCase();
  const shown = (roles || []).filter((role) => [role.name, role.role_id, role.description].some((value) => (value || '').toLowerCase().includes(text)));

  return (
    <div className="space-y-5">
      <PageHeader title="Roles" onRefresh={() => void load()} refreshing={loading} actions={<IconButton icon={FiPlus} label="New role" tone="primary" href="/admin/roles/create" showLabel />} />
      <SearchField value={search} onChange={setSearch} placeholder="Search roles" className="sm:max-w-xs" />
      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={() => void load()} compact />
          : !roles ? <TableSkeleton rows={6} />
          : shown.length === 0 ? <EmptyState title="No roles match" />
          : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={thead}><tr><th className={th}>Role</th><th className={th}>Can work with</th><th className={th}>Permissions</th>{isSuperAdmin && <th className={th}><span className="sr-only">View as</span></th>}</tr></thead>
                <tbody className={rows}>
                  {shown.map((role) => {
                    const all = role.permissions.includes('*');
                    const held = heldBy(role, catalogue);
                    const areas = Object.entries(groupPermissions(held));
                    const href = `/admin/roles/${encodeURIComponent(role.role_id)}/edit`;
                    return (
                      <tr key={role.role_id} onClick={() => router.push(href)} className="cursor-pointer hover:bg-surface-2/60">
                        <td className={td}>
                          <span className="flex items-center gap-2">
                            <Link href={href} onClick={(event) => event.stopPropagation()} className="font-semibold hover:underline">{role.name}</Link>
                            {!role.is_system && <Badge tone="brand">Custom</Badge>}
                          </span>
                          {role.description && <span className="block max-w-sm text-xs text-ink-3">{role.description}</span>}
                        </td>
                        <td className={td}>
                          <span className="flex max-w-xl flex-wrap gap-1">
                            {all ? <Badge tone="good">Everything</Badge> : areas.length === 0 ? <span className="text-ink-3">Nothing yet</span> : areas.map(([name, list]) => <Badge key={name} tip={list.map(permissionLabel).join(', ')}>{name} <span className="tabular-nums text-ink-3">{available[name] ? `${list.length}/${Math.max(list.length, available[name].length)}` : list.length}</span></Badge>)}
                          </span>
                        </td>
                        <td className={`${td} tabular-nums`}>{all ? 'All' : held.length}</td>
                        {isSuperAdmin && <td className={`${td} text-right`}>{canViewAs(role.role_id) && <IconButton icon={FiEye} label={`View as ${role.name}`} tone="plain" onClick={(event) => { event.stopPropagation(); startViewAs(role.role_id); }} />}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  );
}
