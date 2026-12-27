'use client';

import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiRefreshCw, FiSend, FiSettings } from 'react-icons/fi';
import type { Event } from '@/types/events';
import type { TicketJob, TicketPreview, TicketSendRequest } from '@/types/tickets';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { errorMessage } from '@/lib/festFormat';
import { fetchTicketJob, previewTickets, sendTickets } from '@/lib/ticketService';
import ErrorState from '@/components/events/ErrorState';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import { festPrimaryButton } from '@/components/fest/styles';
import TicketFiltersForm from '@/components/tickets/TicketFiltersForm';
import TicketJobCard, { jobIsRunning } from '@/components/tickets/TicketJobCard';
import TicketPreviewCard from '@/components/tickets/TicketPreviewCard';

const POLL_MS = 4000;

const missingChoice = ({ target, event_id, pass_tiers, days }: TicketSendRequest) => {
  if (target === 'EVENT' && !event_id) return 'Choose an event to see who gets the ticket.';
  if (target === 'PASS' && !pass_tiers?.length) return 'Choose at least one pass.';
  if (target === 'DAY' && !days?.length) return 'Choose at least one day.';
  return '';
};

function TicketSender({ dark }: { dark: boolean }) {
  const [request, setRequest] = useState<TicketSendRequest>({ mode: 'PENDING', target: 'ALL', sources: [] });
  const [events, setEvents] = useState<Event[]>([]);
  const [result, setResult] = useState<{ key: string; preview?: TicketPreview; error?: string } | null>(null);
  const [version, setVersion] = useState(0);
  const [job, setJob] = useState<TicketJob | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [starting, setStarting] = useState(false);

  const missing = missingChoice(request);
  // Counts belong to one exact choice: after any change they are read again before anything can be sent
  const key = `${version}:${JSON.stringify(request)}`;
  const current = result?.key === key ? result : null;
  const preview = current?.preview;
  const running = jobIsRunning(job);
  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    Promise.allSettled([fetchEvents(), fetchSpecialEvents()]).then((lists) => {
      const all = lists.flatMap((list) => (list.status === 'fulfilled' ? list.value.events || [] : []));
      setEvents([...new Map(all.map((event) => [event.id, event])).values()].filter((event) => !event.is_parent).sort((a, b) => a.name.localeCompare(b.name)));
    });
    fetchTicketJob().then((res) => setJob(res.job)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (missing) return;
    let active = true;
    const timer = setTimeout(() => {
      previewTickets(request)
        .then((data) => active && setResult({ key, preview: data }))
        .catch((error) => active && setResult({ key, error: errorMessage(error, 'Could not count the tickets') }));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, missing, request]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      fetchTicketJob()
        .then((res) => {
          setJob(res.job);
          if (!jobIsRunning(res.job)) refresh();
        })
        .catch(() => undefined);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, refresh]);

  const send = async () => {
    setStarting(true);
    try {
      const res = await sendTickets(request);
      setJob(res.job);
      toast.success('Sending started. You can leave this page.');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not start sending'));
      fetchTicketJob().then((res) => setJob(res.job)).catch(() => undefined);
    } finally {
      setStarting(false);
      setConfirming(false);
    }
  };

  const count = preview?.summary.to_send || 0;
  const label = `${count} ticket${count === 1 ? '' : 's'}`;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiSend}
        title="Send Tickets"
        subtitle="Everyone gets the same ticket design. Only people with a verified ID get one."
        links={[{ href: '/admin/fest?tab=settings', label: 'Dashboard switch', icon: FiSettings }]}
        onRefresh={refresh}
        refreshing={!missing && !current}
      />

      {job && <TicketJobCard job={job} dark={dark} />}
      <TicketFiltersForm value={request} events={events} dark={dark} disabled={starting} onChange={setRequest} />

      {missing ? (
        <p className="text-sm font-semibold text-amber-500">{missing}</p>
      ) : current?.error ? (
        <ErrorState message={current.error} onRetry={refresh} />
      ) : preview ? (
        <TicketPreviewCard preview={preview} dark={dark} />
      ) : (
        <LoadingBlock label="Counting people…" dark={dark} />
      )}

      <div className="flex justify-end">
        <button type="button" disabled={!count || running || starting || Boolean(missing)} onClick={() => setConfirming(true)} className={festPrimaryButton}>
          {running ? <FiRefreshCw size={16} className="animate-spin" /> : <FiSend size={16} />}
          {running ? 'Sending…' : count ? `Send ${label}` : 'Nothing to send'}
        </button>
      </div>

      <ConfirmDialog
        open={confirming}
        dark={dark}
        title={`Send ${label}?`}
        message={
          request.mode === 'FORCE'
            ? 'This also emails people who already received their ticket. Their old QR keeps working.'
            : 'The ticket is emailed to these people in the background.'
        }
        confirmLabel={`Send ${label}`}
        busy={starting}
        onConfirm={send}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}

export default function TicketsPage() {
  const { isDarkMode: dark, user, isLoading } = useAuth();
  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (user?.role !== 'SUPER_ADMIN') return <Unauthorized />;
  return <TicketSender dark={dark} />;
}
