'use client';

import React, { useState } from 'react';
import { FiSend } from 'react-icons/fi';
import { plural } from '@/lib/format';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { area, control, primary, secondary } from '@/components/ui/styles';

/** Shown when it is open, so every new message starts empty. */
export default function BroadcastModal({ onClose, onSubmit, selectedCount }: { onClose: () => void; onSubmit: (subject: string, body: string) => Promise<void>; selectedCount: number }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    await onSubmit(subject.trim(), body.trim());
    setSending(false);
  };
  return (
    <Dialog
      title={`Email ${plural(selectedCount, 'person', 'people')}`}
      onClose={onClose}
      busy={sending}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={sending}>Cancel</button>
          <button type="submit" form="quick-email" className={primary} disabled={sending || !subject.trim() || !body.trim()}><FiSend size={15} /> {sending ? 'Sending' : 'Send'}</button>
        </>
      }
    >
      <form id="quick-email" onSubmit={send} className="space-y-4">
        <Field title="Subject" needed><input value={subject} onChange={(event) => setSubject(event.target.value)} className={`${control} w-full`} /></Field>
        <Field title="Message" needed><textarea value={body} onChange={(event) => setBody(event.target.value)} rows={8} className={`${area} w-full`} /></Field>
      </form>
    </Dialog>
  );
}
