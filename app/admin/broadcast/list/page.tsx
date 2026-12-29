'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { FiPlus, FiRadio } from 'react-icons/fi';
import { useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useFestResource } from '@/hooks/useFestResource';
import { useCursorTrail, useUrlState } from '@/hooks/useUrlState';
import { audienceName, fetchBroadcasts } from '@/lib/broadcastService';
import { count, dayTime } from '@/lib/format';
import type { BroadcastSummary } from '@/types/broadcast';
import BroadcastStatusBadge from '@/components/broadcast/BroadcastStatusBadge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';

const people = (item: BroadcastSummary) => {
  if (item.status === 'DRAFT') return '—';
  if (item.sent_count === undefined) return count(item.target_count);
  return `${count(item.sent_count)} of ${count(item.target_count)}`;
};

export default function BroadcastListPage() {
  const { can } = useAccess();
  const [wanted, setPage] = useUrlState('page', 1);
  const [size, setSize] = useRows();
  const [trail, setTrail] = useCursorTrail('broadcasts', wanted - 1);
  const page = Math.max(1, Math.min(wanted, trail.length));
  const token = trail[page - 1];
  const load = useCallback(async () => ({ token, size, ...(await fetchBroadcasts(size, token)) }), [token, size]);
  const { data, error, loading, reload } = useFestResource<{ token?: string; size: number; broadcasts: BroadcastSummary[]; next?: string }>(load, true, 'The broadcasts could not be loaded.');
  const turning = Boolean(data) && (data?.token !== token || data?.size !== size);

  const turn = (next: number) => {
    if (next > page && data?.next) setTrail([...trail.slice(0, page), data.next]);
    setPage(next);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Broadcasts"
        onRefresh={reload}
        refreshing={loading || turning}
        actions={can('broadcast:send') && <IconButton icon={FiPlus} label="New broadcast" tone="primary" showLabel href="/admin/broadcast" />}
      />
      <div className="flex sm:justify-end"><RowsSelect value={size} onChange={(next) => { setSize(next); setPage(1); setTrail([undefined]); }} className="w-full sm:w-auto" /></div>
      {error && (!data || turning) ? <ErrorState message={error} onRetry={reload} /> : !data || turning ? <TableSkeleton /> : (
        <div className={`${card} overflow-hidden`}>
          {data.broadcasts.length === 0 ? <EmptyState icon={FiRadio} title="No broadcasts yet">Emails to many people are listed here, drafts too.</EmptyState> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={thead}><tr>{['Subject', 'To', 'Emails sent', 'State', 'Written on'].map((name) => <th key={name} className={th}>{name}</th>)}</tr></thead>
                <tbody className={rows}>
                  {data.broadcasts.map((item) => (
                    <tr key={item.broadcast_id} className="relative hover:bg-surface-2/60">
                      <td className={td}><Link href={`/admin/broadcast/${item.broadcast_id}`} className="font-semibold after:absolute after:inset-0 hover:text-accent-ink">{item.subject || 'No subject'}</Link></td>
                      <td className={td}>{audienceName(item.audience)}</td>
                      <td className={`${td} tabular-nums`}>{people(item)}{item.failed_count ? <span className="block text-xs text-rose-600 dark:text-rose-400">{count(item.failed_count)} failed</span> : null}</td>
                      <td className={td}><BroadcastStatusBadge status={item.status} /></td>
                      <td className={`${td} whitespace-nowrap`}>{dayTime(item.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {data && (page > 1 || data.next) && <Pager page={page} hasNext={Boolean(data.next)} busy={turning} onPage={turn} />}
    </div>
  );
}
