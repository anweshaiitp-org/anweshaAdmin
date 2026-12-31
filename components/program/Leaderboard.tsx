'use client';

import React from 'react';
import { FiDownload } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useCaResource } from '@/hooks/useCaResource';
import { useUrlState } from '@/hooks/useUrlState';
import { downloadCSV } from '@/lib/exportUtils';
import { count } from '@/lib/format';
import IconButton from '@/components/ui/IconButton';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, rows as rowLines, td, th, thead } from '@/components/ui/styles';
import type { Program, ProgramRow } from './types';
import Select from '@/components/ui/Select';

type Kind = 'global' | 'college' | 'state';

export default function Leaderboard({ program }: { program: Program }) {
  const [saved, setKind] = useUrlState('by', 'global');
  const kind: Kind = saved === 'college' || saved === 'state' ? saved : 'global';
  const { data: rows, loading, error, reload } = useCaResource<ProgramRow[]>(`${program.prefix}-${kind}`, () => program.leaderboard(kind), []);
  const [size, setSize] = useRows();
  const list = usePaged(rows, size, { key: kind, name: 'leaders' });
  const name = (row: ProgramRow) => (kind === 'global' ? row.name : kind === 'college' ? row.college_name : row.state) || '';
  const columns: [string, (row: ProgramRow) => number][] = kind === 'global'
    ? [['Referrals', (row) => row.referrals ?? 0], ['Registered', (row) => row.events ?? 0], ['Paid', (row) => row.paid_registrations ?? 0], ['Social posts', (row) => row.social_impact ?? 0], ['Sponsors', (row) => row.sponsorship_leads ?? 0]]
    : [[program.many, (row) => row.ambassadors_count ?? 0]];
  const first = kind === 'global' ? 'Name' : kind === 'college' ? 'College' : 'State';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Select aria-label="Rank by" value={kind} onChange={(event) => setKind(event.target.value)}><option value="global">By person</option><option value="college">By college</option><option value="state">By state</option></Select>
        <span className="ml-auto"><RowsSelect value={size} onChange={setSize} /></span>
        <IconButton icon={FiDownload} label="Download as CSV" disabled={rows.length === 0} onClick={() => downloadCSV(`${program.prefix}-leaderboard-${kind}`, ['Rank', first, ...(kind === 'global' ? ['College', 'State'] : []), 'Points', ...columns.map(([title]) => title)], rows.map((row) => [row.rank, name(row), ...(kind === 'global' ? [row.college_name, row.state] : []), row.points, ...columns.map(([, value]) => value(row))]))} />
      </div>
      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={reload} compact /> : loading ? <TableSkeleton /> : rows.length === 0 ? <EmptyState title="Nobody is approved yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>{first}</th><th className={th}>Rank</th>{columns.map(([title]) => <th key={title} className={th}>{title}</th>)}<th className={th}>Points</th></tr></thead>
              <tbody className={rowLines}>
                {list.shown.map((row) => (
                  <tr key={`${row.rank}-${row.user_id || name(row)}`} className="hover:bg-surface-2/60">
                    <td className={td}><span className="font-semibold">{name(row)}</span>{kind === 'global' && <span className="block text-xs text-ink-3">{[row.college_name, row.state].filter(Boolean).join(', ')}</span>}</td>
                    <td className={td}>{row.rank}</td>
                    {columns.map(([title, value]) => <td key={title} className={td}>{count(value(row))}</td>)}
                    <td className={`${td} font-semibold`}>{count(row.points)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager {...list.pager} />
    </div>
  );
}
