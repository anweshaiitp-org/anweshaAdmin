'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { fetchEvent } from '@/lib/eventService';
import { errorText } from '@/lib/format';
import type { Event } from '@/types/events';
import EventForm from '@/components/events/EventForm';
import BackLink from '@/components/ui/BackLink';
import PageHeader from '@/components/ui/PageHeader';
import { ErrorState, PageSkeleton } from '@/components/ui/States';

export default function EditEventPage() {
  const eventId = decodeURIComponent(useParams<{ eventId: string }>().eventId);
  const [event, setEvent] = useState<Event | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchEvent(eventId);
      if (!res?.event) throw new Error('There is no event with this ID.');
      setEvent(res.event);
    } catch (err) {
      setError(errorText(err, 'The event could not be loaded.'));
    }
  }, [eventId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!event) return <PageSkeleton />;
  return (
    <div className="space-y-5">
      <PageHeader title={`Edit ${event.name}`} actions={<BackLink parent={`/admin/events/${encodeURIComponent(eventId)}`} />} />
      <EventForm initialData={event} />
    </div>
  );
}
