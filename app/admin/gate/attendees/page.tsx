'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiMaximize } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useDebounced } from '@/hooks/useDebounced';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchGateAttendees } from '@/lib/userService';
import { exportGateAttendees } from '@/lib/exportUtils';
import { count, dayTime, errorText } from '@/lib/format';
import ExportDropdown from '@/components/common/ExportDropdown';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';
import { card, control, rows, td, th, thead } from '@/components/ui/styles';

type Gate = 'MAIN_GATE' | 'FEST_ARENA';
type Side = 'INSIDE' | 'OUTSIDE';
interface Attendee { user_id: string; name: string; email: string; phone: string; college: string; anwesha_id: string; gate_status: string; entry_time?: string; exit_time?: string }
type GateStats = Record<string, { inside: number; outside: number; totalEntries: number }>;

export default function AttendeesPage() {
  const { can } = useAccess();
  const [savedGate, setGate] = useUrlState('gate', 'MAIN_GATE');
  const [savedSide, setSide] = useUrlState('side', 'INSIDE');
  const [search, setSearch] = useUrlState('q', '');
  const [size, setSize] = useRows();
  const gate: Gate = savedGate === 'FEST_ARENA' ? 'FEST_ARENA' : 'MAIN_GATE';
  const side: Side = savedSide === 'OUTSIDE' ? 'OUTSIDE' : 'INSIDE';
  const [people, setPeople] = useState<{ key: string; list: Attendee[] } | null>(null);
  const [stats, setStats] = useState<GateStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mayScan = can('gate:scan');
  const text = useDebounced(search, 200).trim().toLowerCase();
  const key = `${gate}-${side}`;

  const loadStats = useCallback(async () => {
    if (!mayScan) return;
    const data = await fetch('/api/gate/stats').then((res) => res.json()).catch(() => null);
    if (data?.gateStats) setStats(data.gateStats);
  }, [mayScan]);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    void loadStats();
    try {
      const res = await fetchGateAttendees({ gate, status: side });
      setPeople({ key: `${gate}-${side}`, list: res.users || [] });
    } catch (err) {
      setError(errorText(err, 'The people could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [gate, side, loadStats]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const current = people?.key === key ? people.list : null;
  const shown = (current || []).filter((item) => !text || [item.name, item.email, item.phone, item.college, item.anwesha_id].some((value) => (value || '').toLowerCase().includes(text)));
  const paged = usePaged(shown, size, { key: `${key}|${text}` });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendees"
        onRefresh={() => void load()}
        refreshing={loading}
        actions={
          <>
            <ExportDropdown label="Download this list" onExport={async (format) => exportGateAttendees(gate, side, shown, format)} />
            {mayScan && <IconButton icon={FiMaximize} label="Open scanner" tone="primary" href="/admin/scanner" showLabel />}
          </>
        }
      />
      <Tabs
        label="Where people are"
        value={side}
        onChange={(value) => setSide(value)}
        items={[{ value: 'INSIDE' as Side, label: 'Inside', count: stats?.[gate]?.inside }, { value: 'OUTSIDE' as Side, label: 'Left', count: stats?.[gate]?.outside }]}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchField value={search} onChange={(value) => setSearch(value)} placeholder="Name, email, phone, college or ID" className="sm:max-w-xs" />
        <select aria-label="Gate" value={gate} onChange={(event) => setGate(event.target.value)} className={control}><option value="MAIN_GATE">Main gate</option><option value="FEST_ARENA">Fest arena</option></select>
        <RowsSelect value={size} onChange={setSize} />
      </div>
      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={() => void load()} compact /> : !current ? <TableSkeleton /> : shown.length === 0 ? <EmptyState title={text ? 'Nobody matches' : side === 'INSIDE' ? 'Nobody is inside' : 'Nobody has left yet'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Person</th><th className={th}>Phone</th><th className={th}>College</th><th className={th}>Entered</th>{side === 'OUTSIDE' && <th className={th}>Left</th>}</tr></thead>
              <tbody className={rows}>
                {paged.shown.map((item) => (
                  <tr key={item.user_id} className="hover:bg-surface-2/60">
                    <td className={td}>
                      {can('users:details') ? <Link href={`/admin/users/${encodeURIComponent(item.user_id)}`} className="font-semibold hover:underline">{item.name}</Link> : <span className="font-semibold">{item.name}</span>}
                      <span className="block font-mono text-xs text-ink-3">{item.anwesha_id}</span>
                    </td>
                    <td className={td}>{item.phone}</td>
                    <td className={td}>{item.college}</td>
                    <td className={`${td} whitespace-nowrap`}>{dayTime(item.entry_time, 'Not saved')}</td>
                    {side === 'OUTSIDE' && <td className={`${td} whitespace-nowrap`}>{dayTime(item.exit_time, 'Not saved')}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {current && shown.length > 0 && <Pager {...paged.pager} summary={`${count(shown.length)} ${side === 'INSIDE' ? 'inside' : 'left'}`} />}
    </div>
  );
}
