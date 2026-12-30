'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { fetchAllEvents } from '@/lib/eventService';
import { exitAttendee } from '@/lib/registrationService';
import { dayTime, errorText } from '@/lib/format';
import { maskAadhaar } from '@/lib/mask';
import type { Event } from '@/types/events';
import type { ExitPass } from '@/types/registration';
import { words } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

export default function ExitUserModal({ userId, userName, onClose }: { userId: string; userName: string; onClose: (exited: boolean) => void }) {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [eventId, setEventId] = useState('');
  const [busy, setBusy] = useState(false);
  const [pass, setPass] = useState<ExitPass | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAllEvents()
      .then((all) => {
        if (!active) return;
        const list = all.filter((event) => event.exit_enabled_at);
        setEvents(list);
        setEventId(list[0]?.id || '');
      })
      .catch((err) => { if (active) setError(errorText(err, 'The events could not be loaded.')); });
    return () => { active = false; };
  }, []);

  const run = async (undo: boolean) => {
    setBusy(true);
    setError('');
    try {
      const res = await exitAttendee(userId, undo && pass ? pass.event_id : eventId, undo);
      toast.success(res.message);
      if (!undo && res.exit) setPass(res.exit);
      else onClose(true);
    } catch (err) {
      setError(errorText(err, undo ? 'The exit could not be undone.' : 'The exit could not be saved.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      title={pass ? 'Exit saved' : 'Mark as left an event'}
      description={userName}
      onClose={() => onClose(Boolean(pass))}
      busy={busy}
      footer={pass ? (
        <>
          <button type="button" className={secondary} onClick={() => void run(true)} disabled={busy}>Undo</button>
          <button type="button" className={primary} onClick={() => onClose(true)} disabled={busy}>Done</button>
        </>
      ) : (
        <>
          <button type="button" className={secondary} onClick={() => onClose(false)} disabled={busy}>Cancel</button>
          <button type="button" className={primary} onClick={() => void run(false)} disabled={busy || !eventId}>{busy ? 'Saving' : 'Mark as left'}</button>
        </>
      )}
    >
      {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      {pass ? (
        <Details
          items={[
            { label: 'Event', value: pass.event_name },
            { label: 'Anwesha ID', value: pass.anwesha_id },
            { label: 'Phone', value: pass.phone_number },
            { label: 'Email', value: pass.email_id },
            { label: `${words(pass.id_card_type) || 'ID card'} number`, value: pass.id_card_type === 'AADHAR' ? maskAadhaar(pass.id_card_number) : pass.id_card_number },
            { label: 'Entered', value: dayTime(pass.entered_at) },
            { label: 'Left', value: dayTime(pass.exited_at) },
          ]}
        />
      ) : !events ? !error && <div className="skeleton h-16" />
        : events.length === 0 ? <p className="text-sm text-ink-2">No event has exit turned on. Set &quot;Exit from the app opens&quot; in the event first.</p>
        : (
          <Field title="Event" hint="Closes only this event. Passes, stay and other events keep working.">
            <Select value={eventId} onChange={(event) => setEventId(event.target.value)} className="w-full">
              {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
            </Select>
          </Field>
        )}
    </Dialog>
  );
}
