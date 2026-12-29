'use client';

import React, { useCallback, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiMaximize, FiRefreshCw, FiRotateCcw, FiSend, FiSlash } from 'react-icons/fi';
import type { TicketAction, TicketDetails, TicketEmailStatus } from '@/types/tickets';
import { useFestResource } from '@/hooks/useFestResource';
import { errorMessage } from '@/lib/festFormat';
import { dayTime } from '@/lib/format';
import { useAccess } from '@/context/AccessContext';
import { fetchUserTicket, runTicketAction } from '@/lib/ticketService';
import { TICKET_FORMATS, downloadTicket, type TicketFormat } from '@/lib/ticketDownload';
import FestTicket from '@/components/FestTicket';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import { festInput, festLabel } from '@/components/fest/styles';
import Badge, { type Tone } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import Dialog from '@/components/ui/Dialog';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';
import { ErrorState } from '@/components/ui/States';
import { secondary } from '@/components/ui/styles';

const EMAIL: Record<TicketEmailStatus, { label: string; tone: Tone }> = {
  NOT_SENT: { label: 'Not sent', tone: 'neutral' },
  QUEUED: { label: 'Being sent', tone: 'wait' },
  SENT: { label: 'Sent', tone: 'good' },
  FAILED: { label: 'Failed', tone: 'bad' }
};

const REASONS: Record<NonNullable<TicketDetails['reason']>, string> = {
  TICKET_REVOKED: 'This ticket is cancelled. The gate refuses it on every day.',
  NO_PAID_REGISTRATION: 'No ticket: there is no fest pass and no confirmed event.',
  ID_NOT_VERIFIED: 'No ticket yet: the ID documents are not verified.',
  MISSING_SIGNATURE: 'No ticket yet: use New QR to create one.'
};

interface TicketSectionProps {
  userId: string;
  userName: string;
  onChanged: () => void;
}

export default function TicketSection({ userId, userName, onChanged }: TicketSectionProps) {
  const loader = useCallback(() => fetchUserTicket(userId), [userId]);
  const { can } = useAccess();
  const { data, error, reload } = useFestResource<TicketDetails>(loader, true, 'Failed to load the ticket');
  const [confirming, setConfirming] = useState<TicketAction | null>(null);
  const [reason, setReason] = useState('');
  const [sendNew, setSendNew] = useState(true);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [saving, setSaving] = useState<TicketFormat | null>(null);
  const ticket = useRef<HTMLCanvasElement>(null);

  if (error && !data) return <Section title="Ticket"><ErrorState message={error} onRetry={reload} compact /></Section>;
  if (!data) return <Section title="Ticket"><div className="skeleton h-20" /></Section>;

  const { email, revoked } = data;
  const status = EMAIL[email.status] || EMAIL.NOT_SENT;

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

  const download = async (format: TicketFormat) => {
    if (!ticket.current) return void toast.error('The ticket is still being drawn. Please try again.');
    setSaving(format);
    try {
      await downloadTicket(ticket.current, data.anweshaId, format);
    } catch (err) {
      toast.error(errorMessage(err, 'The ticket could not be downloaded.'));
    } finally {
      setSaving(null);
    }
  };

  const dialogs: Record<TicketAction, { title: string; message: string; label: string }> = {
    generate: {
      title: email.send_count ? 'Send the ticket again?' : 'Send the ticket?',
      message: `The ticket is emailed to ${userName}.${email.send_count ? ' The QR they already have keeps working.' : ''}`,
      label: 'Send ticket'
    },
    revoke: { title: 'Cancel this ticket?', message: `The gate refuses ${userName} on every day until you restore the ticket.`, label: 'Cancel ticket' },
    restore: { title: 'Restore this ticket?', message: `${userName} can enter again on their valid days, with the same QR.`, label: 'Restore ticket' },
    'reset-qr': { title: 'Make a new QR?', message: `Every QR ${userName} has now stops working. Use this when a ticket was shared or stolen.`, label: 'New QR' }
  };
  const dialog = confirming && dialogs[confirming];

  const buttons = (
    <span className="flex items-center gap-1">
      <Badge tone={revoked ? 'bad' : status.tone}>{revoked ? 'Cancelled' : status.label}</Badge>
      {data.qrToken && <IconButton icon={FiMaximize} label="Show the ticket" tone="plain" onClick={() => setViewing(true)} />}
      {can('tickets:generate') && !data.reason && <IconButton icon={FiSend} label={email.send_count ? 'Send again' : 'Send ticket'} tone="plain" disabled={email.status === 'QUEUED'} onClick={() => setConfirming('generate')} />}
      {can('tickets:restore') && (
        <>
          <IconButton icon={FiRefreshCw} label="New QR" tone="plain" onClick={() => setConfirming('reset-qr')} />
          {revoked
            ? <IconButton icon={FiRotateCcw} label="Restore ticket" tone="plain" onClick={() => setConfirming('restore')} />
            : <IconButton icon={FiSlash} label="Cancel ticket" tone="danger" onClick={() => setConfirming('revoke')} />}
        </>
      )}
    </span>
  );

  return (
    <Section title="Ticket" action={buttons}>
      <div className="space-y-4">
        {data.reason && (
          <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
            {REASONS[data.reason]}
            {revoked && <span className="block text-xs">{revoked.reason ? `“${revoked.reason}”, ` : ''}{dayTime(revoked.at)}</span>}
          </p>
        )}
        {email.status === 'FAILED' && <p className="rounded-lg bg-rose-100 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">The last email failed{email.error ? `: ${email.error}` : '.'}</p>}
        <Details
          items={[
            { label: 'Pass', value: data.pass?.label || 'No fest pass' },
            { label: 'Valid on', value: data.valid_days?.length ? data.valid_days.map((value) => `Day ${value}`).join(', ') : 'No day' },
            { label: 'Accommodation', value: data.accommodation ? 'Yes' : 'No' },
            { label: 'Registered from', value: data.registered_from?.join(', ') || 'No booking yet' },
            { label: 'Team', hidden: !data.team, value: `${data.team?.label || (data.team?.kind === 'GROUP' ? 'Group' : 'Contingent')}${data.team?.leader ? ' (leader)' : ''}` },
            { label: 'Emailed', value: email.sent_at ? `${dayTime(email.sent_at)}${email.send_count > 1 ? `, ${email.send_count} times` : ''}` : 'Not yet' },
            { label: 'Events', wide: true, hidden: !data.events?.length, value: data.events?.map((event) => `${event.name}${event.closed ? ' (left)' : event.day ? ` (day ${event.day})` : ''}`).join(', ') },
          ]}
        />
      </div>

      {dialog && confirming && (
        <ConfirmDialog
          open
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
              <label htmlFor="revoke-reason" className={`${festLabel} needed`}>Why</label>
              <input aria-required id="revoke-reason" value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} className={festInput()} />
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
        <Dialog
          wide
          title="Ticket"
          description={userName}
          onClose={() => setViewing(false)}
          footer={TICKET_FORMATS.map((format) => (
            <button key={format} type="button" className={secondary} disabled={saving !== null} aria-label={`Download as ${format.toUpperCase()}`} onClick={() => void download(format)}>
              <FiDownload size={15} aria-hidden /> {saving === format ? 'Saving…' : format.toUpperCase()}
            </button>
          ))}
        >
          <FestTicket
            ref={ticket}
            name={data.name}
            anweshaId={data.anweshaId}
            college={data.college}
            qrToken={data.qrToken}
            validDays={data.valid_days || []}
            accommodation={data.accommodation === true}
            team={data.team}
            festDays={data.fest_days || []}
            registeredFrom={data.registered_from || []}
          />
        </Dialog>
      )}
    </Section>
  );
}
