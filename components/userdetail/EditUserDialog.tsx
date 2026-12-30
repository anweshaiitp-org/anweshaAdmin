'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { useRoles } from '@/hooks/useRoles';
import { updateUser } from '@/lib/userService';
import { roleName } from '@/lib/roleNames';
import { errorText } from '@/lib/format';
import type { UpdateUserPayload } from '@/types/users';
import type { FullProfile } from '@/types/profile';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import Field, { Check } from '@/components/ui/Field';
import { control, primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';
import DateField from '@/components/ui/DateField';

const GENDERS = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'];
const TYPES = ['STUDENT', 'NON_STUDENT', 'ALUMNI', 'FACULTY'];
const input = `${control} w-full`;

export default function EditUserDialog({ profile, onClose, onSaved }: { profile: FullProfile; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const { isSuperAdmin } = useAccess();
  const roles = useRoles();
  const [initial] = useState(() => ({
    full_name: profile.full_name || '',
    phone_number: profile.phone_number || '',
    college_name: profile.college_name || '',
    gender: profile.gender || '',
    dob: (profile.dob || '').slice(0, 10),
    user_type: profile.user_type || '',
    role: profile.role || 'USER',
    accommodation_selected: Boolean(profile.accommodation_requested ?? profile.accommodation_selected),
    is_email_verified: Boolean(profile.is_email_verified),
    is_locked: Boolean(profile.is_locked),
  }));
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const isSelf = profile.user_id === user?.id;
  const changed = (Object.keys(form) as (keyof typeof form)[]).filter((name) => form[name] !== initial[name]);
  const set = (name: 'full_name' | 'phone_number' | 'college_name' | 'gender' | 'dob' | 'user_type' | 'role') => ({
    value: form[name], className: input,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((previous) => ({ ...previous, [name]: event.target.value })),
  });

  // An Admin may change the role only of people whose role is one that an Admin hands out
  const mayChangeRole = !isSelf && (isSuperAdmin || initial.role === 'USER' || roles.some((role) => role.value === initial.role));
  const roleOptions = [{ value: 'USER', label: roleName('USER') }, ...roles];
  const list = (values: string[], current: string) => [...(current && !values.includes(current) ? [current] : []), ...values].map((value) => <option key={value} value={value}>{words(value)}</option>);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.full_name.trim()) { setProblem('Enter a name.'); return; }
    setSaving(true);
    setProblem('');
    try {
      const payload = Object.fromEntries(changed.map((name) => [name, typeof form[name] === 'string' ? (form[name] as string).trim() : form[name]])) as UpdateUserPayload;
      if (payload.college_name !== undefined) payload.collage_name = payload.college_name;
      await updateUser(profile.user_id, payload);
      toast.success('User saved.');
      onSaved();
    } catch (err) {
      setProblem(errorText(err, 'The user could not be saved.'));
      setSaving(false);
    }
  };

  return (
    <Dialog
      wide
      title="Edit user"
      description={profile.email_id}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="edit-user" className={primary} disabled={saving || changed.length === 0}>{saving ? 'Saving' : 'Save'}</button>
        </>
      }
    >
      <form id="edit-user" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300 sm:col-span-2">{problem}</p>}
        <Field title="Name" needed><input {...set('full_name')} /></Field>
        <Field title="Phone"><input type="tel" {...set('phone_number')} /></Field>
        <Field title="College"><input {...set('college_name')} /></Field>
        <Field title="Date of birth"><DateField {...set('dob')} className="" /></Field>
        <Field title="Gender"><Select {...set('gender')} className="w-full">{!initial.gender && <option value="">Not given</option>}{list(GENDERS, initial.gender)}</Select></Field>
        <Field title="Type of user"><Select {...set('user_type')} className="w-full">{!initial.user_type && <option value="">Not given</option>}{list(TYPES, initial.user_type)}</Select></Field>
        <Field title="Role" className="sm:col-span-2" hint={isSelf ? 'You cannot change your own role.' : mayChangeRole ? roles.find((role) => role.value === form.role)?.desc : 'Only a Super Admin can change this role.'}>
          <Select {...set('role')} className="w-full" disabled={!mayChangeRole}>
            {!roleOptions.some((role) => role.value === initial.role) && <option value={initial.role}>{roleName(initial.role)}</option>}
            {roleOptions.map((role) => <option key={role.value} value={role.value} data-desc={'desc' in role ? role.desc : undefined}>{role.label}</option>)}
          </Select>
        </Field>
        <Check title="Wants accommodation" checked={form.accommodation_selected} onChange={(value) => setForm({ ...form, accommodation_selected: value })} />
        <Check title="Email is verified" checked={form.is_email_verified} onChange={(value) => setForm({ ...form, is_email_verified: value })} />
        <Check title="Lock this account" hint={isSelf ? 'You cannot lock your own account.' : 'They cannot sign in until it is unlocked.'} disabled={isSelf} checked={form.is_locked} onChange={(value) => setForm({ ...form, is_locked: value })} />
      </form>
    </Dialog>
  );
}
