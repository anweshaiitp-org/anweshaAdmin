'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiPlus } from 'react-icons/fi';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchRoles, type RoleRecord } from '@/lib/roleService';
import { groupPermissions } from '@/lib/access';
import { errorText } from '@/lib/format';
import Badge from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';

const areas = (role: RoleRecord) => Object.entries(groupPermissions(role.permissions));

export default function RolesPage() {
  const [search, setSearch] = useUrlState('q', '');
  const [roles, setRoles] = useState<RoleRecord[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRoles(await fetchRoles());
    } catch (err) {
      setError(errorText(err, 'The roles could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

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
                <thead className={thead}><tr><th className={th}>Role</th><th className={th}>Can work with</th><th className={th}>Permissions</th></tr></thead>
                <tbody className={rows}>
                  {shown.map((role) => {
                    const all = role.permissions.includes('*');
                    return (
                      <tr key={role.role_id} className="hover:bg-surface-2/60">
                        <td className={td}>
                          <span className="flex items-center gap-2">
                            <Link href={`/admin/roles/${encodeURIComponent(role.role_id)}/edit`} className="font-semibold hover:underline">{role.name}</Link>
                            {!role.is_system && <Badge tone="brand">Custom</Badge>}
                          </span>
                          {role.description && <span className="block max-w-sm text-xs text-ink-3">{role.description}</span>}
                        </td>
                        <td className={td}>
                          <span className="flex max-w-xl flex-wrap gap-1">
                            {all ? <Badge tone="good">Everything</Badge> : areas(role).length === 0 ? <span className="text-ink-3">Nothing yet</span> : areas(role).map(([name, list]) => <Badge key={name}>{name} <span className="text-ink-3">{list.length}</span></Badge>)}
                          </span>
                        </td>
                        <td className={`${td} tabular-nums`}>{all ? 'All' : role.permissions.length}</td>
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
