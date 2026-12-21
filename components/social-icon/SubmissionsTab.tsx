'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useCaResource } from '@/hooks/useCaResource';
import toast from 'react-hot-toast';
import { FiCheck, FiEdit3, FiExternalLink, FiSearch, FiX } from 'react-icons/fi';
import LoadingBlock from '@/components/fest/LoadingBlock';
import {
  festCard,
  festChip,
  festDivide,
  festGhostButton,
  festInput,
  festLabel,
  festMuted,
  festPrimaryButton,
  festRowHover,
  festTableHead
} from '@/components/fest/styles';
import {
  fetchOfflineSubmissions,
  fetchSocialSubmissions,
  fetchSponsorLeads,
  reviewOffline,
  reviewSocial,
  reviewSponsor
} from '@/lib/socialIconService';
import type { SIOfflineSubmission, SIPointsConfig, SISocialSubmission, SISponsorLead, SISponsorLeadStatus, SISubmissionType } from '@/types/socialIcon';
import {
  SIStatusPill,
  OFFLINE_LABELS,
  PLATFORM_LABELS,
  SPONSOR_LABELS,
  SPONSOR_STATUSES,
  engagementPoints,
  formatDate,
  matches
} from './siConstants';

type AnyRow = SISocialSubmission | SIOfflineSubmission | SISponsorLead;

const FILTERS: Record<SISubmissionType, string[]> = {
  social: ['PENDING', 'APPROVED', 'REJECTED', 'ALL'],
  offline: ['PENDING', 'APPROVED', 'REJECTED', 'ALL'],
  sponsor: ['SUBMITTED', 'REVIEWED', 'MEETING_SCHEDULED', 'CONVERTED', 'REJECTED', 'ALL']
};

const label = (s: string) => (SPONSOR_LABELS as Record<string, string>)[s] || s.charAt(0) + s.slice(1).toLowerCase();

const rowId = (row: AnyRow) => ('lead_id' in row ? row.lead_id : row.submission_id);

interface Props {
  dark: boolean;
  type: SISubmissionType;
  config: SIPointsConfig | null;
  onReviewed?: () => void;
}

export default function SubmissionsTab({ dark, type, config, onReviewed }: Props) {
  const [status, setStatus] = useState(FILTERS[type][0]);
  const { data: rows, loading, error, reload: load } = useCaResource<AnyRow[]>(
    `${type}:${status}`,
    () => (type === 'social' ? fetchSocialSubmissions(status) : type === 'offline' ? fetchOfflineSubmissions(status) : fetchSponsorLeads(status)),
    []
  );
  const [search, setSearch] = useState('');
  const [reviewing, setReviewing] = useState<AnyRow | null>(null);

  const visible = useMemo(
    () =>
      rows.filter((r) =>
        matches(
          search,
          r.ambassador?.full_name,
          r.ambassador?.email_id,
          r.ambassador?.college_name,
          r.ambassador?.referral_code,
          'sponsor_name' in r ? r.sponsor_name : undefined,
          'contact_person' in r ? r.contact_person : undefined
        )
      ),
    [rows, search]
  );

  const done = () => {
    setReviewing(null);
    load();
    onReviewed?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex gap-2 flex-wrap">
          {FILTERS[type].map((f) => (
            <button key={f} type="button" onClick={() => setStatus(f)} className={festChip(status === f, dark)}>
              {f === 'ALL' ? 'All' : label(f)}
            </button>
          ))}
        </div>
        <div className="relative md:w-80">
          <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 ${festMuted(dark)}`} size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Social Icon or sponsor…" aria-label="Search submissions" className={festInput(dark, { icon: true })} />
        </div>
      </div>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {loading ? (
          <LoadingBlock dark={dark} label="Loading submissions…" />
        ) : error ? (
          <p className="p-6 text-sm text-rose-500">{error}</p>
        ) : visible.length === 0 ? (
          <p className={`p-10 text-center text-sm ${festMuted(dark)}`}>Nothing here. {status !== 'ALL' && 'Try the "All" filter.'}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className={festTableHead(dark)}>
                <tr>
                  <th className="px-4 py-3">Social Icon</th>
                  {type === 'social' && <th className="px-4 py-3">Platform</th>}
                  {type === 'social' && <th className="px-4 py-3">Reported engagement</th>}
                  {type === 'offline' && <th className="px-4 py-3">Activity</th>}
                  {type === 'sponsor' && <th className="px-4 py-3">Sponsor</th>}
                  {type === 'sponsor' && <th className="px-4 py-3">Contact</th>}
                  {type !== 'sponsor' && <th className="px-4 py-3">Proof</th>}
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Points</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className={festDivide(dark)}>
                {visible.map((r) => {
                  const reviewable = type === 'sponsor' ? r.status !== 'CONVERTED' : r.status === 'PENDING';
                  return (
                    <tr key={rowId(r)} className={festRowHover(dark)}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{r.ambassador?.full_name || 'Unknown'}</p>
                        <p className={`text-xs ${festMuted(dark)}`}>
                          {r.ambassador?.college_name || '—'}
                          {r.ambassador?.referral_code && <span className="font-mono"> · {r.ambassador.referral_code}</span>}
                        </p>
                      </td>
                      {'platform' in r && (
                        <>
                          <td className="px-4 py-3">{PLATFORM_LABELS[r.platform] || r.platform}</td>
                          <td className={`px-4 py-3 text-xs tabular-nums ${festMuted(dark)}`}>
                            {r.views} views · {r.likes} likes · {r.comments} comments · {r.shares} shares · {r.saves} saves
                          </td>
                        </>
                      )}
                      {'activity_type' in r && <td className="px-4 py-3">{OFFLINE_LABELS[r.activity_type] || r.activity_type}</td>}
                      {'sponsor_name' in r && (
                        <>
                          <td className="px-4 py-3 font-semibold">{r.sponsor_name}</td>
                          <td className="px-4 py-3 text-xs">
                            <p>{r.contact_person}</p>
                            <a href={`mailto:${r.contact_email}`} className="text-violet-500 hover:underline">{r.contact_email}</a>
                            <p className={festMuted(dark)}>{r.contact_phone}</p>
                          </td>
                        </>
                      )}
                      {'proof_url' in r && (
                        <td className="px-4 py-3">
                          <a href={r.proof_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-violet-500 hover:underline">
                            Open <FiExternalLink size={12} />
                          </a>
                        </td>
                      )}
                      <td className="px-4 py-3"><SIStatusPill status={r.status} /></td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">{r.points_awarded || 0}</td>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap ${festMuted(dark)}`}>{formatDate(r.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        {reviewable ? (
                          <button type="button" onClick={() => setReviewing(r)} className={festGhostButton(dark)}>
                            <FiEdit3 size={14} /> {type === 'sponsor' ? 'Update' : 'Review'}
                          </button>
                        ) : (
                          <span className={`text-xs ${festMuted(dark)}`}>Done</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reviewing && 'platform' in reviewing && <SocialReview dark={dark} config={config} sub={reviewing} onClose={() => setReviewing(null)} onDone={done} />}
      {reviewing && 'activity_type' in reviewing && <OfflineReview dark={dark} config={config} sub={reviewing} onClose={() => setReviewing(null)} onDone={done} />}
      {reviewing && 'sponsor_name' in reviewing && <SponsorReview dark={dark} config={config} lead={reviewing} onClose={() => setReviewing(null)} onDone={done} />}
    </div>
  );
}

function ReviewShell({ dark, title, children, onClose, busy }: { dark: boolean; title: string; children: React.ReactNode; onClose: () => void; busy: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full max-w-lg rounded-2xl border shadow-2xl p-6 max-h-[90vh] overflow-y-auto ${dark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className={`p-1 rounded-lg cursor-pointer ${festMuted(dark)} hover:text-rose-500`}>
            <FiX size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const COUNT_FIELDS = ['views', 'likes', 'comments', 'shares', 'saves'] as const;

function SocialReview({ dark, config, sub, onClose, onDone }: { dark: boolean; config: SIPointsConfig | null; sub: SISocialSubmission; onClose: () => void; onDone: () => void }) {
  const [counts, setCounts] = useState<Record<(typeof COUNT_FIELDS)[number], string>>({
    views: String(sub.views || 0),
    likes: String(sub.likes || 0),
    comments: String(sub.comments || 0),
    shares: String(sub.shares || 0),
    saves: String(sub.saves || 0)
  });
  const [busy, setBusy] = useState(false);

  const parsed = COUNT_FIELDS.map((f) => Number(counts[f]));
  const valid = parsed.every((n) => Number.isInteger(n) && n >= 0);
  const preview = valid && config ? engagementPoints(config, parsed[0], parsed[1], parsed[2], parsed[3], parsed[4]) : null;

  const submit = async (status: 'APPROVED' | 'REJECTED') => {
    setBusy(true);
    try {
      if (status === 'APPROVED') {
        const [views, likes, comments, shares, saves] = parsed;
        const res = await reviewSocial({ submission_id: sub.submission_id, status, views, likes, comments, shares, saves });
        toast.success(`Approved: ${res.data?.points_awarded ?? preview?.points} points awarded`);
      } else {
        await reviewSocial({ submission_id: sub.submission_id, status });
        toast.success('Submission rejected');
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReviewShell dark={dark} title="Review social post" onClose={onClose} busy={busy}>
      <p className={`text-sm mb-1 ${festMuted(dark)}`}>
        {sub.ambassador?.full_name || 'Social Icon'} · {PLATFORM_LABELS[sub.platform] || sub.platform}
      </p>
      <a href={sub.proof_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-violet-500 hover:underline break-all">
        {sub.proof_url} <FiExternalLink size={12} className="shrink-0" />
      </a>
      <p className={`text-xs mt-3 mb-2 ${festMuted(dark)}`}>Open the post and correct the numbers if they don&apos;t match what you see.</p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {COUNT_FIELDS.map((f) => (
          <div key={f}>
            <label htmlFor={`ca-${f}`} className={festLabel}>{f}</label>
            <input
              id={`ca-${f}`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={counts[f]}
              onChange={(e) => setCounts((c) => ({ ...c, [f]: e.target.value }))}
              className={festInput(dark, { invalid: !(Number.isInteger(Number(counts[f])) && Number(counts[f]) >= 0) })}
            />
          </div>
        ))}
      </div>
      <div className={`mt-4 rounded-xl p-3 text-sm ${dark ? 'bg-gray-900/60' : 'bg-gray-50'}`}>
        {preview ? (
          <>
            Points if approved: <b className="text-violet-500">{preview.points}</b>
            <span className={`text-xs ${festMuted(dark)}`}> (score {preview.score}; views capped at {config?.social.view_cap.toLocaleString('en-IN')}; minimum {config?.social.min_points})</span>
          </>
        ) : !valid ? (
          <span className="text-rose-500">Counts must be whole numbers of 0 or more.</span>
        ) : (
          <span className={festMuted(dark)}>Points preview unavailable (config not loaded). The server still calculates them.</span>
        )}
      </div>
      <div className="flex justify-end gap-3 mt-6">
        <button type="button" onClick={() => submit('REJECTED')} disabled={busy} className={`${festGhostButton(dark)} !text-rose-500`}>
          <FiX size={14} /> Reject
        </button>
        <button type="button" onClick={() => submit('APPROVED')} disabled={busy || !valid} className={festPrimaryButton}>
          <FiCheck size={14} /> Approve
        </button>
      </div>
    </ReviewShell>
  );
}

function OfflineReview({ dark, config, sub, onClose, onDone }: { dark: boolean; config: SIPointsConfig | null; sub: SIOfflineSubmission; onClose: () => void; onDone: () => void }) {
  const max = config?.offline.max_points ?? 500;
  const [points, setPoints] = useState(String(config?.offline.default_points ?? 50));
  const [busy, setBusy] = useState(false);
  const n = Number(points);
  const valid = Number.isInteger(n) && n >= 0 && n <= max;

  const submit = async (status: 'APPROVED' | 'REJECTED') => {
    setBusy(true);
    try {
      await reviewOffline(status === 'APPROVED' ? { submission_id: sub.submission_id, status, points_awarded: n } : { submission_id: sub.submission_id, status });
      toast.success(status === 'APPROVED' ? `Approved: ${n} points awarded` : 'Submission rejected');
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReviewShell dark={dark} title="Review offline publicity" onClose={onClose} busy={busy}>
      <p className={`text-sm mb-1 ${festMuted(dark)}`}>
        {sub.ambassador?.full_name || 'Social Icon'} · {OFFLINE_LABELS[sub.activity_type] || sub.activity_type}
      </p>
      <a href={sub.proof_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-violet-500 hover:underline break-all">
        {sub.proof_url} <FiExternalLink size={12} className="shrink-0" />
      </a>
      <div className="mt-4">
        <label htmlFor="ca-offline-points" className={festLabel}>Points to award (0–{max})</label>
        <input id="ca-offline-points" type="number" min={0} max={max} step={1} value={points} onChange={(e) => setPoints(e.target.value)} className={festInput(dark, { invalid: !valid })} />
        <p className={`text-xs mt-1 ${festMuted(dark)}`}>Default is {config?.offline.default_points ?? 50}. Give more for bigger reach (e.g. many posters or a full classroom drive).</p>
      </div>
      <div className="flex justify-end gap-3 mt-6">
        <button type="button" onClick={() => submit('REJECTED')} disabled={busy} className={`${festGhostButton(dark)} !text-rose-500`}>
          <FiX size={14} /> Reject
        </button>
        <button type="button" onClick={() => submit('APPROVED')} disabled={busy || !valid} className={festPrimaryButton}>
          <FiCheck size={14} /> Approve
        </button>
      </div>
    </ReviewShell>
  );
}

function SponsorReview({ dark, config, lead, onClose, onDone }: { dark: boolean; config: SIPointsConfig | null; lead: SISponsorLead; onClose: () => void; onDone: () => void }) {
  const options = SPONSOR_STATUSES.filter((s) => s !== lead.status);
  const [next, setNext] = useState<SISponsorLeadStatus>(options[0]);
  const [busy, setBusy] = useState(false);
  const target = config?.sponsor[next];
  const toAdd = target === undefined ? null : Math.max(0, target - (lead.points_awarded || 0));

  const submit = async () => {
    setBusy(true);
    try {
      const res = await reviewSponsor(lead.lead_id, next);
      toast.success(res.message || 'Lead updated');
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReviewShell dark={dark} title="Update sponsorship lead" onClose={onClose} busy={busy}>
      <p className="font-semibold">{lead.sponsor_name}</p>
      <p className={`text-sm ${festMuted(dark)}`}>
        {lead.contact_person} · {lead.contact_email} · {lead.contact_phone}
      </p>
      <p className={`text-sm mt-1 ${festMuted(dark)}`}>
        Brought in by {lead.ambassador?.full_name || 'a Social Icon'}. Current status: {SPONSOR_LABELS[lead.status]} ({lead.points_awarded || 0} pts so far).
      </p>
      <div className="mt-4">
        <label htmlFor="ca-sponsor-status" className={festLabel}>New status</label>
        <select id="ca-sponsor-status" value={next} onChange={(e) => setNext(e.target.value as SISponsorLeadStatus)} className={festInput(dark)}>
          {options.map((s) => (
            <option key={s} value={s}>
              {SPONSOR_LABELS[s]}{config ? ` (${config.sponsor[s]} pts total)` : ''}
            </option>
          ))}
        </select>
        <p className={`text-xs mt-1 ${festMuted(dark)}`}>
          {toAdd === null ? 'Points come from the current config.' : toAdd > 0 ? `The Social Icon gets ${toAdd} more points.` : 'No extra points. Points already awarded are not taken back.'}
        </p>
      </div>
      <div className="flex justify-end gap-3 mt-6">
        <button type="button" onClick={onClose} disabled={busy} className={festGhostButton(dark)}>Cancel</button>
        <button type="button" onClick={submit} disabled={busy} className={festPrimaryButton}>Save status</button>
      </div>
    </ReviewShell>
  );
}
