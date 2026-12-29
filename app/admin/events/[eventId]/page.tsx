'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FiClipboard, FiEdit2, FiExternalLink, FiLogOut, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAccess } from '@/context/AccessContext';
import { useGoBack } from '@/hooks/useGoBack';
import { deleteEvent, fetchEvent, getEventPosterUrl, parseOrganizers } from '@/lib/eventService';
import { safeHtml } from '@/lib/safeHtml';
import { dayTime, errorText, rupees } from '@/lib/format';
import type { Event } from '@/types/events';
import ExitAllModal from '@/components/events/ExitAllModal';
import BackLink from '@/components/ui/BackLink';
import Badge, { words } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { ErrorState, PageSkeleton } from '@/components/ui/States';
import { useConfirm } from '@/components/ui/useConfirm';
import { rows, td, th, thead } from '@/components/ui/styles';

const LIST = '/admin/events/list';

export default function EventPage() {
  const eventId = decodeURIComponent(useParams<{ eventId: string }>().eventId);
  const { can } = useAccess();
  const goBack = useGoBack(LIST);
  const [event, setEvent] = useState<Event | null>(null);
  const [poster, setPoster] = useState<{ url?: string; error?: string }>({});
  const [error, setError] = useState('');
  const [exiting, setExiting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchEvent(eventId);
      if (!res?.event) throw new Error('There is no event with this ID.');
      setEvent(res.event);
      if (res.event.poster) {
        getEventPosterUrl(eventId)
          .then((answer) => setPoster({ url: answer.url }))
          .catch((err) => setPoster({ error: errorText(err, 'The poster could not be loaded.') }));
      }
    } catch (err) {
      setError(errorText(err, 'The event could not be loaded.'));
    }
  }, [eventId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const remove = async () => {
    if (!event) return;
    const yes = await confirm({ title: 'Delete this event?', body: <><span className="font-medium text-ink">{event.name}</span> will be deleted. This cannot be undone.</>, action: 'Delete' });
    if (!yes) return;
    setDeleting(true);
    try {
      await deleteEvent(event.id);
      toast.success('Event deleted.');
      goBack();
    } catch (err) {
      toast.error(errorText(err, 'The event could not be deleted.'));
      setDeleting(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!event) return <PageSkeleton />;

  const base = `/admin/events/${encodeURIComponent(event.id)}`;
  const organisers = parseOrganizers(event.organizer);
  const links = [
    { label: 'Rulebook', url: event.rulebook_url },
    { label: 'Video', url: event.video },
    { label: 'Registration page', url: event.registration_link },
    { label: 'Payment link', url: event.payment_link },
  ].filter((item) => item.url && /^https?:\/\//i.test(item.url));

  return (
    <div className="space-y-5">
      <PageHeader
        title={event.name}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tone={event.is_active ? 'good' : 'neutral'}>{event.is_active ? 'Visible' : 'Hidden'}</Badge>
            {event.is_special && <Badge tone="brand">{words(event.special_event_type) || 'Special'}</Badge>}
            {event.is_parent && <Badge>Parent event</Badge>}
            {event.fest_day && <Badge>Day {event.fest_day}</Badge>}
            {event.tags?.map((tag) => <Badge key={tag}>{words(tag)}</Badge>)}
          </span>
        }
        actions={
          <>
            <BackLink parent={LIST} />
            {can('registrations:read') && !event.is_parent && <IconButton icon={FiClipboard} label="Registrations" href={`/admin/registration/events?eventId=${encodeURIComponent(event.id)}`} />}
            {event.exit_enabled_at && can('gate:exit_all') && <IconButton icon={FiLogOut} label="Exit everyone inside" onClick={() => setExiting(true)} />}
            {can('events:delete') && <IconButton icon={FiTrash2} label="Delete event" tone="danger" onClick={() => void remove()} disabled={deleting} />}
            {can('events:update') && <IconButton icon={FiEdit2} label="Edit" tone="primary" href={`${base}/edit`} showLabel />}
          </>
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          <Section title="Times">
            <Details
              items={[
                { label: 'Event starts', value: dayTime(event.start_time, 'Not set') },
                { label: 'Event ends', value: dayTime(event.end_time, 'Not set') },
                { label: 'Registration deadline', value: dayTime(event.registration_deadline, 'None, the form stays open') },
                { label: 'Exit from the app opens', value: dayTime(event.exit_enabled_at, 'Off') },
              ]}
            />
          </Section>
          <Section title="Details">
            <Details
              items={[
                { label: 'Event ID', value: <span className="font-mono text-xs">{event.id}</span>, copy: event.id },
                { label: 'Venue', value: event.is_online ? 'Online' : event.venue },
                { label: 'Team size', value: event.max_team_size <= 1 ? 'Single' : event.min_team_size === event.max_team_size ? event.max_team_size : `${event.min_team_size} to ${event.max_team_size}` },
                { label: 'Registration fee', value: event.registration_fee ? rupees(event.registration_fee) : 'Free' },
                { label: 'Prize', value: event.prize },
                { label: 'Aadhaar', value: event.require_aadhar ? 'Needed before registering' : 'Not needed' },
                { label: 'Campus Ambassador points', value: event.ca_points },
                { label: 'Part of', value: event.parent_event_id && <Link href={`/admin/events/${encodeURIComponent(event.parent_event_id)}`} className="font-medium text-accent-ink hover:underline">Open the parent event</Link>, hidden: !event.parent_event_id },
                { label: 'Earlier edition', value: event.edition, hidden: !event.edition },
              ]}
            />
          </Section>
          {event.sub_events && event.sub_events.length > 0 && (
            <Section title="Sub-events" flush>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={thead}><tr><th className={th}>Name</th><th className={th}>Event time</th><th className={th}>Fee</th><th className={th}>Status</th></tr></thead>
                  <tbody className={rows}>
                    {event.sub_events.map((item) => (
                      <tr key={item.id}>
                        <td className={td}><Link href={`/admin/events/${encodeURIComponent(item.id)}`} className="font-semibold hover:underline">{item.name}</Link></td>
                        <td className={td}>{dayTime(item.start_time, 'Not set')}</td>
                        <td className={td}>{item.registration_fee ? rupees(item.registration_fee) : 'Free'}</td>
                        <td className={td}><Badge tone={item.is_active ? 'good' : 'neutral'}>{item.is_active ? 'Visible' : 'Hidden'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
          {event.description && (
            <Section title="Description">
              <div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: safeHtml(event.description) }} />
            </Section>
          )}
        </div>

        <div className="space-y-5">
          <Section title="Poster" flush>
            {poster.url
              // eslint-disable-next-line @next/next/no-img-element -- a signed address that changes on every visit
              ? <img src={poster.url} alt={`Poster of ${event.name}`} className="w-full" />
              : <p className="px-4 py-8 text-center text-sm text-ink-3">{poster.error || (event.poster ? 'Loading the poster' : 'No poster yet')}</p>}
          </Section>
          <Section title="Organisers">
            {organisers.length === 0 ? <p className="text-sm text-ink-3">None named</p> : (
              <ul className="space-y-2.5 text-sm">
                {organisers.map(([name, contact], index) => (
                  <li key={index} className="flex justify-between gap-3">
                    <span className="font-medium">{name || contact}</span>
                    {name && contact && (/^\+?[\d\s-]{8,}$/.test(contact) ? <a href={`tel:${contact.replace(/[^\d+]/g, '')}`} className="tabular-nums text-accent-ink hover:underline">{contact}</a> : <span className="text-ink-2">{contact}</span>)}
                  </li>
                ))}
              </ul>
            )}
          </Section>
          {links.length > 0 && (
            <Section title="Links">
              <ul className="space-y-2.5 text-sm">
                {links.map((item) => <li key={item.label}><a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-accent-ink hover:underline">{item.label} <FiExternalLink size={13} aria-hidden /></a></li>)}
              </ul>
            </Section>
          )}
          <p className="px-1 text-xs text-ink-3">Last change {dayTime(event.updated_at)}. Place in the list: {event.order ?? 0}.</p>
        </div>
      </div>
      {exiting && <ExitAllModal eventId={event.id} eventName={event.name} onClose={() => setExiting(false)} />}
      {confirmDialog}
    </div>
  );
}
