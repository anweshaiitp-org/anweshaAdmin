'use client';

import React, { useState } from 'react';
import { FiSend } from 'react-icons/fi';
import { count, plural } from '@/lib/format';
import Details from '@/components/ui/Details';
import Dialog from '@/components/ui/Dialog';
import { Check } from '@/components/ui/Field';
import { primary, secondary } from '@/components/ui/styles';

interface Props { subject: string; audience: string; people: number; again?: boolean; busy: boolean; onClose: () => void; onSend: () => void }

export default function SendDialog({ subject, audience, people, again, busy, onClose, onSend }: Props) {
  const [sure, setSure] = useState(false);
  return (
    <Dialog
      title={again ? 'Send this email again?' : 'Send this email?'}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={secondary}>Cancel</button>
          <button type="button" onClick={onSend} disabled={!sure || people === 0 || busy} className={primary}><FiSend size={15} /> {busy ? 'Sending' : `Send to ${count(people)}`}</button>
        </>
      }
    >
      <div className="space-y-4">
        <Details items={[{ label: 'Subject', value: subject, wide: true }, { label: 'To', value: audience }, { label: 'Emails', value: count(people) }]} />
        {again && <p className="text-sm text-amber-700 dark:text-amber-300">People who already got this email get it a second time.</p>}
        {people === 0 ? <p className="text-sm text-ink-2">No one with an email address matches this choice.</p> : <Check title={`Send ${plural(people, 'email')}. This cannot be undone.`} checked={sure} onChange={setSure} />}
      </div>
    </Dialog>
  );
}
