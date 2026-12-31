'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { updateFormEntry } from '@/lib/festService';
import { errorText } from '@/lib/format';
import type { EntryDetails, FormEntry } from '@/types/forms';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { control, primary, secondary } from '@/components/ui/styles';

const GENDERS = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'];
const FIELDS = ['full_name', 'phone_number', 'gender', 'dob', 'college_name', 'college_id_number'] as const;
const input = `${control} w-full`;

interface Props { formId: string; entry: FormEntry; onClose: () => void; onSaved: () => void }

/** Corrects what someone filled in. Only the changed fields are sent, so an old entry with gaps can still be edited. */
export default function EditEntryDialog({ formId, entry, onClose, onSaved }: Props) {
  const [initial] = useState(() => Object.fromEntries(FIELDS.map((name) => [name, entry[name] || ''])) as Record<keyof EntryDetails, string>);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const changed = FIELDS.filter((name) => form[name].trim() !== initial[name]);
  const set = (name: keyof EntryDetails) => ({
    value: form[name], className: input,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((previous) => ({ ...previous, [name]: event.target.value })),
  });

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setProblem('');
    try {
      await updateFormEntry(formId, entry.id, Object.fromEntries(changed.map((name) => [name, form[name].trim()])));
      toast.success('Entry saved.');
      onSaved();
    } catch (err) {
      setProblem(errorText(err, 'The entry could not be saved.'));
      setSaving(false);
    }
  };

  return (
    <Dialog
      wide
      title="Edit entry"
      description={entry.email_id}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="edit-entry" className={primary} disabled={saving || changed.length === 0}>{saving ? 'Saving' : 'Save'}</button>
        </>
      }
    >
      <form id="edit-entry" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300 sm:col-span-2">{problem}</p>}
        <Field title="Name" needed><input maxLength={100} {...set('full_name')} /></Field>
        <Field title="Phone"><input type="tel" {...set('phone_number')} /></Field>
        <Field title="Date of birth"><input type="date" {...set('dob')} /></Field>
        <Field title="Gender">
          <select {...set('gender')}>
            {!GENDERS.includes(initial.gender) && <option value={initial.gender}>{initial.gender ? words(initial.gender) : 'Not given'}</option>}
            {GENDERS.map((value) => <option key={value} value={value}>{words(value)}</option>)}
          </select>
        </Field>
        <Field title="College"><input maxLength={150} {...set('college_name')} /></Field>
        <Field title="College ID number"><input maxLength={50} {...set('college_id_number')} /></Field>
        <p className="text-xs text-ink-3 sm:col-span-2">{entry.has_account ? 'This also changes their account, which tickets and the profile show. ' : ''}The email and the Aadhaar number cannot be changed here.</p>
      </form>
    </Dialog>
  );
}
