'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { adminEditRegistration } from '@/lib/registrationService';
import type { AdminEditRegistrationPayload } from '@/types/registration';
import { errorText } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import { control, hint, label, primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

export interface EditableRegistration {
  registration_type?: 'solo' | 'team';
  event_id?: string;
  event_name?: string;
  user_id?: string;
  anwesha_id?: string;
  full_name?: string;
  team_id?: string;
  team_name?: string;
  payment_status?: string;
  registration_status?: string;
  amount_paid?: number;
  payment_id?: string;
  has_attended?: boolean;
  leader_anwesha_id?: string;
}

interface Props {
  registration: EditableRegistration;
  onClose: () => void;
  onSaved: () => void;
}

const PAYMENT = ['PAID', 'PENDING', 'UNPAID', 'FAILED', 'CANCELLED'];
const REGISTRATION = ['CONFIRMED', 'PENDING', 'CANCELLED'];
const text = (value: unknown) => (value === undefined || value === null ? '' : String(value));

/** Sends only what was changed, so a value that this list did not know is never overwritten with a guess. */
export default function EditRegistrationModal({ registration, onClose, onSaved }: Props) {
  const isTeam = registration.registration_type === 'team' || Boolean(registration.team_id);
  const [initial] = useState(() => ({
    payment_status: text(registration.payment_status).toUpperCase(),
    registration_status: text(registration.registration_status).toUpperCase(),
    amount_paid: text(registration.amount_paid),
    payment_id: text(registration.payment_id),
    has_attended: registration.has_attended === undefined ? '' : registration.has_attended ? 'yes' : 'no',
    team_name: text(registration.team_name),
    leader_anwesha_id: text(registration.leader_anwesha_id),
  }));
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const set = (name: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((previous) => ({ ...previous, [name]: event.target.value }));
  const changed = (Object.keys(form) as (keyof typeof form)[]).filter((name) => form[name].trim() !== initial[name].trim());

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const fields: Partial<AdminEditRegistrationPayload> = {};
    for (const name of changed) {
      const value = form[name].trim();
      if (name === 'amount_paid') {
        const amount = Number(value);
        if (value === '' || !Number.isFinite(amount) || amount < 0) { setProblem('Enter the amount paid as a number, 0 or more.'); return; }
        fields.amount_paid = amount;
      } else if (name === 'has_attended') {
        if (value) fields.has_attended = value === 'yes';
      } else if (!value && name !== 'payment_id') {
        setProblem('A field that had a value cannot be left empty.');
        return;
      } else fields[name] = value;
    }
    setSaving(true);
    setProblem('');
    try {
      await adminEditRegistration({
        type: isTeam ? 'team' : 'solo',
        event_id: registration.event_id,
        ...(isTeam ? { team_id: registration.team_id } : { user_id: registration.user_id, anwesha_id: registration.anwesha_id }),
        ...fields,
      });
      toast.success('Registration saved.');
      onSaved();
    } catch (error) {
      setProblem(errorText(error, 'The registration could not be saved.'));
      setSaving(false);
    }
  };

  const options = (list: string[], current: string) => (
    <>
      {!current && <option value="">Not known, leave as it is</option>}
      {(current && !list.includes(current) ? [current, ...list] : list).map((value) => <option key={value} value={value}>{words(value)}</option>)}
    </>
  );

  return (
    <Dialog
      title="Edit registration"
      description={[isTeam ? registration.team_name || registration.team_id : registration.full_name || registration.anwesha_id, registration.event_name].filter(Boolean).join(', ')}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="edit-registration" className={primary} disabled={saving || changed.length === 0}>{saving ? 'Saving' : 'Save'}</button>
        </>
      }
    >
      <form id="edit-registration" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300 sm:col-span-2">{problem}</p>}
        {isTeam && (
          <>
            <div><label className={`${label} ${initial.team_name ? 'needed' : ''}`} htmlFor="er-team">Team name</label><input aria-required={Boolean(initial.team_name)} id="er-team" value={form.team_name} onChange={set('team_name')} className={`${control} w-full`} /></div>
            <div><label className={`${label} ${initial.leader_anwesha_id ? 'needed' : ''}`} htmlFor="er-leader">Leader&apos;s Anwesha ID</label><input aria-required={Boolean(initial.leader_anwesha_id)} id="er-leader" value={form.leader_anwesha_id} onChange={set('leader_anwesha_id')} className={`${control} w-full font-mono`} /></div>
          </>
        )}
        <div><label className={label} htmlFor="er-pay">Payment</label><Select dots id="er-pay" value={form.payment_status} onChange={set('payment_status')} className="w-full">{options(PAYMENT, initial.payment_status)}</Select></div>
        <div><label className={label} htmlFor="er-reg">Registration</label><Select dots id="er-reg" value={form.registration_status} onChange={set('registration_status')} className="w-full">{options(REGISTRATION, initial.registration_status)}</Select></div>
        <div>
          <label className={`${label} ${initial.amount_paid ? 'needed' : ''}`} htmlFor="er-amount">Amount paid (₹)</label>
          <input aria-required={Boolean(initial.amount_paid)} id="er-amount" type="number" min="0" inputMode="decimal" value={form.amount_paid} onChange={set('amount_paid')} className={`${control} w-full`} />
          {initial.amount_paid === '' && <p className={hint}>Not known here. Left empty, it stays as saved.</p>}
        </div>
        <div>
          <label className={label} htmlFor="er-id">Payment ID</label>
          <input id="er-id" value={form.payment_id} onChange={set('payment_id')} className={`${control} w-full font-mono`} />
        </div>
        {!isTeam && (
          <div><label className={label} htmlFor="er-att">Attended</label>
            <Select id="er-att" value={form.has_attended} onChange={set('has_attended')} className="w-full">
              {initial.has_attended === '' && <option value="">Not known, leave as it is</option>}
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </Select>
          </div>
        )}
      </form>
    </Dialog>
  );
}
