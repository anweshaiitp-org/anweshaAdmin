'use client';

import React, { useState } from 'react';
import { useCaResource } from '@/hooks/useCaResource';
import { FiDownload } from 'react-icons/fi';
import LoadingBlock from '@/components/fest/LoadingBlock';
import { festCard, festChip, festDivide, festGhostButton, festMuted, festRowHover, festTableHead } from '@/components/fest/styles';
import { fetchLeaderboard } from '@/lib/socialIconService';
import type { SILeaderboardRow, SILeaderboardType } from '@/types/socialIcon';

const TYPES: { id: SILeaderboardType; label: string }[] = [
  { id: 'global', label: 'Social Icons' },
  { id: 'college', label: 'By college' },
  { id: 'state', label: 'By state' }
];

const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default function LeaderboardTab({ dark }: { dark: boolean }) {
  const [type, setType] = useState<SILeaderboardType>('global');
  const { data: rows, loading, error } = useCaResource<SILeaderboardRow[]>(type, () => fetchLeaderboard(type), []);

  const exportCsv = () => {
    const header =
      type === 'global'
        ? ['Rank', 'Name', 'College', 'State', 'Points', 'Referrals', 'Event registrations', 'Paid registrations', 'Social posts', 'Sponsor leads']
        : ['Rank', type === 'college' ? 'College' : 'State', 'Points', 'Social Icons'];
    const body = rows.map((r) =>
      type === 'global'
        ? [r.rank, r.name, r.college_name, r.state, r.points, r.referrals, r.events, r.paid_registrations, r.social_impact, r.sponsorship_leads]
        : [r.rank, type === 'college' ? r.college_name : r.state, r.points, r.ambassadors_count]
    );
    const csv = [header, ...body].map((line) => line.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `social-icon-leaderboard-${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          {TYPES.map((t) => (
            <button key={t.id} type="button" onClick={() => setType(t.id)} className={festChip(type === t.id, dark)}>
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={exportCsv} disabled={!rows.length} className={festGhostButton(dark)}>
          <FiDownload size={14} /> Export CSV
        </button>
      </div>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {loading ? (
          <LoadingBlock dark={dark} label="Loading leaderboard…" />
        ) : error ? (
          <p className="p-6 text-sm text-rose-500">{error}</p>
        ) : rows.length === 0 ? (
          <p className={`p-10 text-center text-sm ${festMuted(dark)}`}>No approved Social Icons yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className={festTableHead(dark)}>
                <tr>
                  <th className="px-4 py-3 w-16">#</th>
                  <th className="px-4 py-3">{type === 'global' ? 'Social Icon' : type === 'college' ? 'College' : 'State'}</th>
                  {type === 'global' ? (
                    <>
                      <th className="px-4 py-3 text-right">Referrals</th>
                      <th className="px-4 py-3 text-right">Event regs</th>
                      <th className="px-4 py-3 text-right">Paid regs</th>
                      <th className="px-4 py-3 text-right">Social</th>
                      <th className="px-4 py-3 text-right">Leads</th>
                    </>
                  ) : (
                    <th className="px-4 py-3 text-right">Social Icons</th>
                  )}
                  <th className="px-4 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className={festDivide(dark)}>
                {rows.map((r) => (
                  <tr key={`${r.rank}-${r.user_id || r.college_name || r.state}`} className={festRowHover(dark)}>
                    <td className="px-4 py-3 font-black tabular-nums">{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</td>
                    <td className="px-4 py-3">
                      {type === 'global' ? (
                        <>
                          <p className="font-semibold">{r.name}</p>
                          <p className={`text-xs ${festMuted(dark)}`}>{r.college_name} · {r.state}</p>
                        </>
                      ) : (
                        <p className="font-semibold">{type === 'college' ? r.college_name : r.state}</p>
                      )}
                    </td>
                    {type === 'global' ? (
                      <>
                        <td className="px-4 py-3 text-right tabular-nums">{r.referrals ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{r.events ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{r.paid_registrations ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{r.social_impact ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{r.sponsorship_leads ?? 0}</td>
                      </>
                    ) : (
                      <td className="px-4 py-3 text-right tabular-nums">{r.ambassadors_count ?? 0}</td>
                    )}
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-violet-500">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
