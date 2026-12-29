'use client';

import React, { useEffect, useState } from 'react';
import { exitEveryoneInside } from '@/lib/registrationService';
import { count, errorText, plural } from '@/lib/format';
import type { ExitAllSummary } from '@/types/registration';
import Dialog from '@/components/ui/Dialog';
import Stats from '@/components/ui/Stat';
import { button, primary, secondary } from '@/components/ui/styles';

export default function ExitAllModal({ eventId, eventName, onClose }: { eventId: string; eventName: string; onClose: () => void }) {
  const [preview, setPreview] = useState<ExitAllSummary | null>(null);
  const [result, setResult] = useState<ExitAllSummary | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    exitEveryoneInside(eventId, true)
      .then((res) => { if (active) setPreview(res.summary); })
      .catch((err) => { if (active) setError(errorText(err, 'The people inside could not be counted.')); });
    return () => { active = false; };
  }, [eventId]);

  const run = async () => {
    setRunning(true);
    setError('');
    try {
      setResult((await exitEveryoneInside(eventId, false)).summary);
    } catch (err) {
      setError(errorText(err, 'The exit did not finish. Open this again to see who is still inside.'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog
      title={result ? 'Everyone was let out' : 'Exit everyone inside?'}
      description={eventName}
      onClose={onClose}
      busy={running}
      footer={result ? <button type="button" className={primary} onClick={onClose}>Done</button> : (
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={running}>Cancel</button>
          <button type="button" className={`${button} bg-rose-600 text-white hover:bg-rose-700`} onClick={() => void run()} disabled={running || !preview || preview.inside === 0}>
            {running ? 'Working' : preview ? `Exit ${plural(preview.inside, 'person', 'people')}` : 'Exit'}
          </button>
        </>
      )}
    >
      <div className="space-y-4 text-sm text-ink-2">
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
        {result ? (
          <>
            <Stats items={[{ label: 'Let out', value: count(result.exited) }, { label: 'Not done', value: count(result.failed) }]} />
            {result.failed > 0 && <p>Their gate status changed at the same moment. Run this again for them.</p>}
          </>
        ) : (
          <>
            <Stats loading={!preview && !error} items={[{ label: 'Inside now', value: count(preview?.inside) }, { label: 'Not inside', value: count(preview?.not_inside) }, { label: 'Already left', value: count(preview?.already_exited) }, { label: 'Confirmed', value: count(preview?.confirmed) }]} />
            <p>This closes only this event for everyone who is inside today. Their passes, stay and other events keep working with the same QR.</p>
          </>
        )}
      </div>
    </Dialog>
  );
}
