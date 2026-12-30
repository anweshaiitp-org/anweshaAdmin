'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { FiCheck, FiX } from 'react-icons/fi';
import { count, errorText } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { control, primary, secondary } from '@/components/ui/styles';
import { SPONSOR_STEPS, socialPoints, type PointsRules } from './points';
import type { Program, Queue, ReviewStatus, Submission } from './types';
import Select from '@/components/ui/Select';

const COUNTS = ['views', 'likes', 'comments', 'shares', 'saves'] as const;
const whole = (value: string) => value.trim() !== '' && Number.isInteger(Number(value)) && Number(value) >= 0;
const input = `${control} w-full`;

export default function ReviewDialog({ program, type, item, rules, onClose, onDone }: { program: Program; type: Queue; item: Submission; rules: PointsRules | null; onClose: () => void; onDone: () => void }) {
  const steps = SPONSOR_STEPS.filter((step) => step !== item.status);
  const [numbers, setNumbers] = useState(COUNTS.map((name) => String(item[name] || 0)));
  const [points, setPoints] = useState(String(rules?.offline.default_points ?? 50));
  const [step, setStep] = useState<(typeof SPONSOR_STEPS)[number]>(steps[0]);
  const [busy, setBusy] = useState(false);
  const most = rules?.offline.max_points ?? 500;
  const valid = type === 'social' ? numbers.every(whole) : type === 'offline' ? whole(points) && Number(points) <= most : true;
  const more = rules ? Math.max(0, rules.sponsor[step] - (item.points_awarded || 0)) : null;

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'The decision could not be saved.'));
      setBusy(false);
    }
  };
  const decide = (status: ReviewStatus) => {
    const base = { submission_id: item.submission_id || '', status };
    const approved = status === 'APPROVED';
    if (type === 'social') return run(() => program.reviewSocial(approved ? { ...base, ...Object.fromEntries(COUNTS.map((name, index) => [name, Number(numbers[index])])) } : base), approved ? 'Approved.' : 'Rejected.');
    return run(() => program.reviewOffline(approved ? { ...base, points_awarded: Number(points) } : base), approved ? 'Approved.' : 'Rejected.');
  };

  return (
    <Dialog
      title={type === 'sponsor' ? item.sponsor_name || 'Sponsor' : `Review: ${words(item.platform || item.activity_type)}`}
      description={`From ${item.ambassador?.full_name || 'an unknown person'}`}
      onClose={onClose}
      busy={busy}
      footer={type === 'sponsor' ? (
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={primary} onClick={() => void run(() => program.reviewSponsor(item.lead_id || '', step), 'Status saved.')} disabled={busy}>Save</button>
        </>
      ) : (
        <>
          <button type="button" className={secondary} onClick={() => void decide('REJECTED')} disabled={busy}><FiX size={15} /> Reject</button>
          <button type="button" className={primary} onClick={() => void decide('APPROVED')} disabled={busy || !valid}><FiCheck size={15} /> Approve</button>
        </>
      )}
    >
      <div className="space-y-4">
        {type === 'social' && (
          <>
            <p className="text-sm text-ink-2">Open the proof and correct the numbers if they are different.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {COUNTS.map((name, index) => <Field key={name} title={words(name)} needed><input type="number" min={0} step={1} value={numbers[index]} onChange={(event) => setNumbers(numbers.map((value, position) => (position === index ? event.target.value : value)))} className={input} /></Field>)}
            </div>
            <p className="text-sm">{!valid ? <span className="text-rose-600 dark:text-rose-400">Enter whole numbers.</span> : rules ? <>Worth <span className="font-semibold">{count(socialPoints(rules, numbers.map(Number)))} points</span></> : 'The server counts the points.'}</p>
          </>
        )}
        {type === 'offline' && <Field title="Points" needed hint={`Up to ${count(most)}. Give more for work that reached more people.`}><input type="number" min={0} max={most} step={1} value={points} onChange={(event) => setPoints(event.target.value)} className={input} /></Field>}
        {type === 'sponsor' && (
          <>
            <p className="text-sm text-ink-2">{[item.contact_person, item.contact_phone, item.contact_email].filter(Boolean).join(', ')}</p>
            <Field title="New status" hint={more === null ? undefined : more > 0 ? `Gives ${count(more)} more points.` : 'Gives no more points. Points already given stay.'}>
              <Select dots value={step} onChange={(event) => setStep(event.target.value as typeof step)} className="w-full">{steps.map((value) => <option key={value} value={value}>{words(value)}</option>)}</Select>
            </Field>
          </>
        )}
      </div>
    </Dialog>
  );
}
