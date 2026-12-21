'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiCopy, FiSearch, FiX } from 'react-icons/fi';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import LoadingBlock from '@/components/fest/LoadingBlock';
import { festCard, festChip, festDivide, festGhostButton, festInput, festMuted, festRowHover, festTableHead } from '@/components/fest/styles';
import { approveApplication, rejectApplication } from '@/lib/caService';
import type { CampusAmbassador, CAStatus } from '@/types/ca';
import { CAStatusPill, formatDate, matches } from './caConstants';

type Filter = CAStatus | 'ALL';
const FILTERS: Filter[] = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];

interface Props {
  dark: boolean;
  ambassadors: CampusAmbassador[];
  loading: boolean;
  error: string;
  onChanged: () => void;
}

export default function ApplicationsTab({ dark, ambassadors, loading, error, onChanged }: Props) {
  const [filter, setFilter] = useState<Filter>('PENDING');
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState<{ ca: CampusAmbassador; action: 'approve' | 'reject' } | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(
    () =>
      ambassadors.filter(
        (ca) =>
          (filter === 'ALL' || ca.status === filter) &&
          matches(search, ca.user_details?.full_name, ca.user_details?.email_id, ca.user_details?.anwesha_id, ca.college_name, ca.state, ca.referral_code)
      ),
    [ambassadors, filter, search]
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: ambassadors.length };
    ambassadors.forEach((ca) => (c[ca.status] += 1));
    return c;
  }, [ambassadors]);

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.action === 'approve') {
        const res = await approveApplication(pending.ca.user_id);
        toast.success(`Approved. Referral code: ${res.referral_code}`);
      } else {
        await rejectApplication(pending.ca.user_id);
        toast.success('Application rejected');
      }
      setPending(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).then(
      () => toast.success('Referral code copied'),
      () => toast.error('Could not copy')
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={festChip(filter === f, dark)}>
              {f.charAt(0) + f.slice(1).toLowerCase()} ({counts[f]})
            </button>
          ))}
        </div>
        <div className="relative md:w-80">
          <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 ${festMuted(dark)}`} size={16} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, college, code…"
            aria-label="Search applications"
            className={festInput(dark, { icon: true })}
          />
        </div>
      </div>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {loading ? (
          <LoadingBlock dark={dark} label="Loading applications…" />
        ) : error ? (
          <p className="p-6 text-sm text-rose-500">{error}</p>
        ) : rows.length === 0 ? (
          <p className={`p-10 text-center text-sm ${festMuted(dark)}`}>No applications match this view.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className={festTableHead(dark)}>
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">College / State</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Referral code</th>
                  <th className="px-4 py-3 text-right">Points</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={festDivide(dark)}>
                {rows.map((ca) => (
                  <tr key={ca.user_id} className={festRowHover(dark)}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{ca.user_details?.full_name || 'Unknown user'}</p>
                      <p className={`text-xs ${festMuted(dark)}`}>{ca.user_details?.email_id || ca.user_id}</p>
                      {ca.user_details?.phone_number && <p className={`text-xs ${festMuted(dark)}`}>{ca.user_details.phone_number}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <p>{ca.college_name}</p>
                      <p className={`text-xs ${festMuted(dark)}`}>{ca.state}</p>
                    </td>
                    <td className="px-4 py-3"><CAStatusPill status={ca.status} /></td>
                    <td className="px-4 py-3">
                      {ca.referral_code ? (
                        <button type="button" onClick={() => copy(ca.referral_code!)} className="inline-flex items-center gap-1.5 font-mono font-bold text-violet-500 hover:underline cursor-pointer" title="Copy">
                          {ca.referral_code} <FiCopy size={12} />
                        </button>
                      ) : (
                        <span className={festMuted(dark)}>—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">{ca.total_points || 0}</td>
                    <td className={`px-4 py-3 text-xs whitespace-nowrap ${festMuted(dark)}`}>{formatDate(ca.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {ca.status !== 'APPROVED' && (
                          <button type="button" onClick={() => setPending({ ca, action: 'approve' })} className={`${festGhostButton(dark)} !text-emerald-500`}>
                            <FiCheck size={14} /> Approve
                          </button>
                        )}
                        {ca.status === 'PENDING' && (
                          <button type="button" onClick={() => setPending({ ca, action: 'reject' })} className={`${festGhostButton(dark)} !text-rose-500`}>
                            <FiX size={14} /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!pending}
        dark={dark}
        busy={busy}
        tone={pending?.action === 'reject' ? 'danger' : 'primary'}
        title={pending?.action === 'approve' ? 'Approve campus ambassador?' : 'Reject application?'}
        message={
          pending?.action === 'approve'
            ? `${pending.ca.user_details?.full_name || 'This applicant'} gets a referral code and can start earning points.`
            : `${pending?.ca.user_details?.full_name || 'This applicant'} will be told the application was rejected. They can apply again later.`
        }
        confirmLabel={pending?.action === 'approve' ? 'Approve' : 'Reject'}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
