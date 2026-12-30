'use client';

import React, { useState } from 'react';
import { FiEdit2, FiExternalLink } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useCaResource } from '@/hooks/useCaResource';
import { useUrlState } from '@/hooks/useUrlState';
import { count, day } from '@/lib/format';
import { Status, words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, rows as rowLines, td, th, thead } from '@/components/ui/styles';
import ReviewDialog from './ReviewDialog';
import type { PointsRules } from './points';
import type { Program, Queue, Submission } from './types';
import Select from '@/components/ui/Select';

const FILTERS: Record<Queue, string[]> = {
  social: ['PENDING', 'APPROVED', 'REJECTED', 'ALL'],
  offline: ['PENDING', 'APPROVED', 'REJECTED', 'ALL'],
  sponsor: ['SUBMITTED', 'REVIEWED', 'MEETING_SCHEDULED', 'CONVERTED', 'REJECTED', 'ALL'],
};
const SUBJECT: Record<Queue, string> = { social: 'Post', offline: 'Work', sponsor: 'Sponsor' };

/** People paste these links, so only web addresses are opened. */
export const safeLink = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : undefined);

export default function Submissions({ program, type, rules, onReviewed }: { program: Program; type: Queue; rules: PointsRules | null; onReviewed: () => void }) {
  const { can } = useAccess();
  const [saved, setStatus] = useUrlState('state', '');
  const status = FILTERS[type].includes(saved) ? saved : FILTERS[type][0];
  const [search, setSearch] = useUrlState('q', '');
  const [reviewing, setReviewing] = useState<Submission | null>(null);
  const { data: items, loading, error, reload } = useCaResource<Submission[]>(`${program.prefix}-${type}-${status}`, () => program.submissions(type, status), []);
  const mayReview = can(`${program.prefix}:${type}:review`);
  const text = search.trim().toLowerCase();
  const shown = items.filter((item) => !text || [item.ambassador?.full_name, item.ambassador?.email_id, item.ambassador?.college_name, item.ambassador?.referral_code, item.sponsor_name, item.contact_person].some((value) => (value || '').toLowerCase().includes(text)));
  const [size, setSize] = useRows();
  const list = usePaged(shown, size, { key: `${status}|${text}`, name: type });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchField value={search} onChange={setSearch} placeholder={type === 'sponsor' ? 'Name, college or sponsor' : 'Name, college or code'} className="sm:max-w-xs" />
        <Select dots aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value === FILTERS[type][0] ? '' : event.target.value)}>{FILTERS[type].map((item) => <option key={item} value={item}>{words(item)}</option>)}</Select>
        <RowsSelect value={size} onChange={setSize} />
      </div>
      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={reload} compact /> : loading ? <TableSkeleton rows={5} /> : shown.length === 0 ? <EmptyState title={text ? 'Nothing matches' : status === FILTERS[type][0] ? 'Nothing is waiting' : 'Nothing here'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>From</th><th className={th}>{SUBJECT[type]}</th>{type === 'sponsor' && <th className={th}>Contact</th>}<th className={th}>Status</th><th className={th}>Points</th><th className={th}>Sent on</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className={rowLines}>
                {list.shown.map((item) => (
                  <tr key={item.lead_id || item.submission_id} className="hover:bg-surface-2/60">
                    <td className={td}><span className="font-semibold">{item.ambassador?.full_name || 'Unknown'}</span><span className="block text-xs text-ink-3">{item.ambassador?.college_name}</span></td>
                    <td className={td}>
                      {item.sponsor_name || words(item.platform || item.activity_type)}
                      {type === 'social' && <span className="block text-xs text-ink-3">{count(item.views || 0)} views, {count(item.likes || 0)} likes</span>}
                    </td>
                    {type === 'sponsor' && <td className={td}>{item.contact_person}<span className="block text-xs text-ink-3">{[item.contact_phone, item.contact_email].filter(Boolean).join(', ')}</span></td>}
                    <td className={td}><Status value={item.status} /></td>
                    <td className={td}>{count(item.points_awarded || 0)}</td>
                    <td className={`${td} whitespace-nowrap`}>{day(item.created_at)}</td>
                    <td className={td}>
                      <span className="flex justify-end">
                        {safeLink(item.proof_url) && <IconButton icon={FiExternalLink} label="Open the proof" tone="plain" href={item.proof_url} external />}
                        {mayReview && (type === 'sponsor' ? item.status !== 'CONVERTED' : item.status === 'PENDING') && <IconButton icon={FiEdit2} label={type === 'sponsor' ? 'Change status' : 'Review'} tone="plain" onClick={() => setReviewing(item)} />}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager {...list.pager} />
      {reviewing && <ReviewDialog program={program} type={type} item={reviewing} rules={rules} onClose={() => setReviewing(null)} onDone={() => { setReviewing(null); reload(); onReviewed(); }} />}
    </div>
  );
}
