'use client';

import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { FiMaximize, FiRefreshCw, FiRotateCcw, FiSend, FiSlash, FiTag, FiX } from 'react-icons/fi';
import type { TicketAction, TicketDetails, TicketEmailStatus } from '@/types/tickets';
import { useFestResource } from '@/hooks/useFestResource';
import { errorMessage, formatIST } from '@/lib/festFormat';
import { fetchUserTicket, runTicketAction } from '@/lib/ticketService';
import FestTicket from '@/components/FestTicket';
import ErrorState from '@/components/events/ErrorState';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import LoadingBlock from '@/components/fest/LoadingBlock';
import { StatusPill } from '@/components/fest/StatusPill';
import { festCard, festGhostButton, festInput, festLabel, festMuted } from '@/components/fest/styles';

const EMAIL: Record<TicketEmailStatus, { label: string; tone: 'gray' | 'amber' | 'emerald' | 'rose' }> = {
  NOT_SENT: { label: 'Not sent', tone: 'gray' },
  QUEUED: { label: 'Being sent', tone: 'amber' },
  SENT: { label: 'Sent', tone: 'emerald' },
  FAILED: { label: 'Failed', tone: 'rose' }
};

const REASONS: Record<NonNullable<TicketDetails['reason']>, string> = {
  TICKET_REVOKED: 'This ticket is revoked. The gate refuses it on every day.',
  NO_PAID_REGISTRATION: 'No ticket: there is no fest pass and no confirmed event.',
  ID_NOT_VERIFIED: 'No ticket yet: the ID documents are not verified.',
  MISSING_SIGNATURE: 'No ticket yet: use Reset QR to create one.'
};

interface TicketSectionProps {
  isDark: boolean;
  userId: string;
  userName: string;
  canManage: boolean;
  onChanged: () => void;
}

export default function TicketSection({ isDark, userId, userName, canManage, onChanged }: TicketSectionProps) {
  const loader = useCallback(() => fetchUserTicket(userId), [userId]);
  const { data, loading, error, reload } = useFestResource<TicketDetails>(loader, true, 'Failed to load the ticket');
  const [confirming, setConfirming] = useState<TicketAction | null>(null);
  const [reason, setReason] = useState('');
  const [sendNew, setSendNew] = useState(true);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(false);

  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <LoadingBlock label="Loading ticket…" dark={isDark} />;

  const { email, revoked } = data;
  const status = EMAIL[email.status];
  const muted = festMuted(isDark);
  const ghost = festGhostButton(isDark);

  const run = async (action: TicketAction) => {
    setBusy(true);
    try {
      const body = action === 'revoke' ? { reason: reason.trim() } : action === 'reset-qr' ? { send_new: sendNew } : {};
      const res = await runTicketAction(userId, action, body);
      toast.success(res.message);
      setConfirming(null);
      setReason('');
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, 'That did not work. Please try again.'));
    } finally {
      setBusy(false);
      reload();
    }
  };

  const dialogs: Record<TicketAction, { title: string; message: string; label: string }> = {
    generate: {
      title: email.send_count ? 'Send the ticket again?' : 'Send the ticket?',
      message: `The ticket is emailed to ${userName}.${email.send_count ? ' The QR they already have keeps working.' : ''}`,
      label: 'Send ticket'
    },
    revoke: { title: 'Revoke this ticket?', message: `The gate refuses ${userName} on every day until you restore the ticket.`, label: 'Revoke ticket' },
    restore: { title: 'Restore this ticket?', message: `${userName} can enter again on their valid days, with the same QR.`, label: 'Restore ticket' },
    'reset-qr': { title: 'Reset the QR?', message: `Every QR ${userName} has now stops working. Use this when a ticket was shared or stolen.`, label: 'Reset QR' }
  };
  const dialog = confirming && dialogs[confirming];

  return (
    <section className={`p-6 ${festCard(isDark)} ${isDark ? 'text-white' : 'text-gray-900'}`} aria-labelledby="ticket-title">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 id="ticket-title" className="text-base font-bold flex items-center gap-2 flex-wrap">
            <FiTag size={17} className="text-violet-500" /> Ticket
            <StatusPill tone={revoked ? 'rose' : status.tone} label={revoked ? 'Revoked' : status.label} />
          </h2>
          <p className={`text-xs mt-1 ${muted}`}>
            {email.sent_at ? `Emailed ${formatIST(email.sent_at)}` : 'Not emailed yet'}
            {email.send_count > 1 && ` · sent ${email.send_count} times`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.qrToken && (
            <button type="button" className={ghost} onClick={() => setViewing(true)}>
              <FiMaximize size={14} /> View ticket
            </button>
          )}
          {canManage && (
            <>
              {!data.reason && (
                <button type="button" className={ghost} disabled={email.status === 'QUEUED'} onClick={() => setConfirming('generate')}>
                  <FiSend size={14} /> {email.send_count ? 'Send again' : 'Send ticket'}
                </button>
              )}
              <button type="button" className={ghost} onClick={() => setConfirming('reset-qr')}>
                <FiRefreshCw size={14} /> Reset QR
              </button>
              {revoked ? (
                <button type="button" className={ghost} onClick={() => setConfirming('restore')}>
                  <FiRotateCcw size={14} /> Restore ticket
                </button>
              ) : (
                <button type="button" className={`${ghost} text-rose-500!`} onClick={() => setConfirming('revoke')}>
                  <FiSlash size={14} /> Revoke ticket
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {data.reason && (
        <p className={`mt-4 text-sm font-semibold ${revoked ? 'text-rose-500' : 'text-amber-500'}`}>
          {REASONS[data.reason]}
          {revoked && <span className="block text-xs font-medium mt-1">{revoked.reason ? `“${revoked.reason}” · ` : ''}{formatIST(revoked.at)}</span>}
        </p>
      )}
      {email.status === 'FAILED' && <p className="mt-4 text-sm font-semibold text-rose-500">The last email failed{email.error ? `: ${email.error}` : ''}</p>}

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 text-sm">
        {([
          ['Pass', data.pass?.label || 'No fest pass'],
          ['Valid on', data.valid_days.length ? data.valid_days.map((day) => `Day ${day}`).join(', ') : 'No day'],
          ['Accommodation', data.stay ? `Yes, ${data.stay.label}` : data.accommodation ? 'Yes' : 'No'],
          ['Registered from', data.registered_from.join(', ') || '—']
        ] as const).map(([label, value]) => (
          <div key={label}>
            <dt className={`text-[11px] font-semibold uppercase tracking-wider ${muted}`}>{label}</dt>
            <dd className="font-semibold mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>
      {data.events.length > 0 && (
        <p className="text-sm mt-4">
          <span className={`text-[11px] font-semibold uppercase tracking-wider mr-2 ${muted}`}>Events</span>
          {data.events.map((event) => `${event.name}${event.closed ? ' (exited)' : event.day ? ` (Day ${event.day})` : ''}`).join(', ')}
        </p>
      )}
      {loading && <p className={`text-xs mt-3 ${muted}`}>Refreshing…</p>}

      {dialog && confirming && (
        <ConfirmDialog
          open
          dark={isDark}
          title={dialog.title}
          message={dialog.message}
          confirmLabel={dialog.label}
          tone={confirming === 'revoke' || confirming === 'reset-qr' ? 'danger' : 'primary'}
          busy={busy}
          confirmDisabled={confirming === 'revoke' && !reason.trim()}
          onConfirm={() => run(confirming)}
          onCancel={() => setConfirming(null)}
        >
          {confirming === 'revoke' && (
            <div>
              <label htmlFor="revoke-reason" className={festLabel}>Why</label>
              <input id="revoke-reason" value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} className={festInput(isDark)} />
            </div>
          )}
          {confirming === 'reset-qr' && !revoked && (
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input type="checkbox" checked={sendNew} onChange={(event) => setSendNew(event.target.checked)} className="w-4 h-4 accent-violet-600" />
              Email the new ticket now
            </label>
          )}
        </ConfirmDialog>
      )}

      {viewing && data.qrToken && (
        <div className="fixed inset-0 z-[150] bg-black/90 overflow-y-auto p-4" onClick={() => setViewing(false)}>
          <div role="dialog" aria-modal="true" aria-label={`Ticket of ${userName}`} className="relative w-full max-w-[340px] mx-auto my-8" onClick={(event) => event.stopPropagation()}>
            <button type="button" aria-label="Close" onClick={() => setViewing(false)} className="ml-auto mb-3 block text-white bg-white/10 hover:bg-white/20 p-2.5 rounded-full cursor-pointer">
              <FiX size={22} />
            </button>
            <FestTicket
              name={data.name}
              anweshaId={data.anweshaId}
              college={data.college}
              qrToken={data.qrToken}
              tier={data.pass?.tier}
              validDays={data.valid_days}
              events={data.events}
              stayVariant={data.stay?.variant}
              registeredFrom={data.registered_from}
              payLater={data.pass?.pay_later}
            />
          </div>
        </div>
      )}
    </section>
  );
}
