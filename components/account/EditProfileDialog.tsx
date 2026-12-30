'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { control, primary, secondary } from '@/components/ui/styles';
import { errorText } from '@/lib/format';
import { updateUserProfile } from '@/lib/userService';
import type { UserProfile } from '@/types/user';
import Select from '@/components/ui/Select';
import DateField from '@/components/ui/DateField';

const input = `${control} w-full`;

export default function EditProfileDialog({ profile, onClose, onDone }: { profile: UserProfile; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({
    full_name: profile.full_name || '', phone_number: profile.phone_number || '', collage_name: profile.collage_name || profile.college_name || '',
    gender: profile.gender || '', dob: (profile.dob || '').slice(0, 10), instagram_id: profile.instagram_id || '',
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const set = (name: keyof typeof form) => ({ value: form[name], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: event.target.value }) });

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    try {
      await updateUserProfile({ ...form, full_name: form.full_name.trim(), instagram_id: form.instagram_id.trim().replace(/^@/, ''), gender: form.gender || undefined, dob: form.dob || undefined });
      toast.success('Profile saved.');
      onDone();
    } catch (err) {
      setProblem(errorText(err, 'The profile could not be saved.'));
      setBusy(false);
    }
  };
  return (
    <Dialog
      title="Edit profile"
      onClose={onClose}
      busy={busy}
      footer={<><button type="button" onClick={onClose} disabled={busy} className={secondary}>Cancel</button><button type="submit" form="profile-form" disabled={busy} className={primary}>{busy ? 'Saving' : 'Save'}</button></>}
    >
      <form id="profile-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-800 sm:col-span-2 dark:bg-rose-500/10 dark:text-rose-300">{problem}</p>}
        <Field title="Full name" needed><input required {...set('full_name')} className={input} /></Field>
        <Field title="Phone"><input type="tel" {...set('phone_number')} className={input} /></Field>
        <Field title="College" className="sm:col-span-2"><input {...set('collage_name')} className={input} /></Field>
        <Field title="Gender"><Select {...set('gender')} className="w-full"><option value="">Not given</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></Select></Field>
        <Field title="Date of birth"><DateField {...set('dob')} className="" /></Field>
        <Field title="Instagram" className="sm:col-span-2"><input {...set('instagram_id')} className={input} /></Field>
      </form>
    </Dialog>
  );
}
