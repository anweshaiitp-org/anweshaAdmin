'use client';

import React from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiCheck, FiX } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useUrlState } from '@/hooks/useUrlState';
import { count, day, errorText } from '@/lib/format';
import { Status, words } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import SearchField from '@/components/ui/SearchField';
import { EmptyState } from '@/components/ui/States';
import { useConfirm } from '@/components/ui/useConfirm';
import { card, control, rows, td, th, thead } from '@/components/ui/styles';
import type { Program, ProgramMember } from './types';

const FILTERS = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];

export default function Applications({ program, members, onChanged }: { program: Program; members: ProgramMember[]; onChanged: () => void }) {
  const { can } = useAccess();
  const [filter, setFilter] = useUrlState('status', 'PENDING');
  const [search, setSearch] = useUrlState('q', '');
  const [confirm, confirmDialog] = useConfirm();
  const text = search.trim().toLowerCase();
  const total = (status: string) => (status === 'ALL' ? members.length : members.filter((item) => item.status === status).length);
  const shown = members.filter((item) =>
    (filter === 'ALL' || item.status === filter) &&
    (!text || [item.user_details?.full_name, item.user_details?.email_id, item.user_details?.anwesha_id, item.college_name, item.state, item.referral_code].some((value) => (value || '').toLowerCase().includes(text))));
  const [size, setSize] = useRows();
  const list = usePaged(shown, size, { key: `${filter}|${text}`, name: 'applications' });
  const mayApprove = can(`${program.prefix}:applications:approve`);
  const mayReject = can(`${program.prefix}:applications:reject`);

  const decide = async (item: ProgramMember, approve: boolean) => {
    const name = <span className="font-medium text-ink">{item.user_details?.full_name || 'This person'}</span>;
    const yes = await confirm(approve
      ? { title: 'Approve this application?', body: <>{name} gets a referral code and starts to earn points.</>, action: 'Approve', safe: true }
      : { title: 'Reject this application?', body: <>{name} is told about it and can apply again later.</>, action: 'Reject' });
    if (!yes) return;
    try {
      if (approve) {
        const res = await program.approve(item.user_id);
        toast.success(res.referral_code ? `Approved. The code is ${res.referral_code}.` : 'Approved.');
      } else {
        await program.reject(item.user_id);
        toast.success('Rejected.');
      }
      onChanged();
    } catch (err) {
      toast.error(errorText(err, 'The decision could not be saved.'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchField value={search} onChange={setSearch} placeholder="Name, email, college or code" className="sm:max-w-xs" />
        <select aria-label="Status" value={filter} onChange={(event) => setFilter(event.target.value)} className={control}>{FILTERS.map((item) => <option key={item} value={item}>{words(item)} ({total(item)})</option>)}</select>
        <RowsSelect value={size} onChange={setSize} />
      </div>
      <div className={`${card} overflow-hidden`}>
        {shown.length === 0 ? <EmptyState title={filter === 'PENDING' && !text ? 'No application is waiting' : 'No application matches'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Applicant</th><th className={th}>College</th><th className={th}>Status</th><th className={th}>Referral code</th><th className={th}>Points</th><th className={th}>Applied</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className={rows}>
                {list.shown.map((item) => (
                  <tr key={item.user_id} className="hover:bg-surface-2/60">
                    <td className={td}>
                      {can('users:details') ? <Link href={`/admin/users/${encodeURIComponent(item.user_id)}`} className="font-semibold hover:underline">{item.user_details?.full_name || 'Unknown'}</Link> : <span className="font-semibold">{item.user_details?.full_name || 'Unknown'}</span>}
                      <span className="block text-xs text-ink-3">{item.user_details?.email_id}</span>
                    </td>
                    <td className={td}>{item.college_name}<span className="block text-xs text-ink-3">{item.state}</span></td>
                    <td className={td}><Status value={item.status} /></td>
                    <td className={td}>{item.referral_code ? <span className="inline-flex items-center gap-1 font-mono">{item.referral_code}<CopyButton value={item.referral_code} label="Copy the code" /></span> : ''}</td>
                    <td className={td}>{count(item.total_points || 0)}</td>
                    <td className={`${td} whitespace-nowrap`}>{day(item.created_at)}</td>
                    <td className={td}>
                      <span className="flex justify-end">
                        {mayApprove && item.status !== 'APPROVED' && <IconButton icon={FiCheck} label="Approve" tone="plain" onClick={() => void decide(item, true)} />}
                        {mayReject && item.status === 'PENDING' && <IconButton icon={FiX} label="Reject" tone="danger" onClick={() => void decide(item, false)} />}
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
      {confirmDialog}
    </div>
  );
}
