'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FiMoon, FiSun } from 'react-icons/fi';
import AnweshaLogo from '@/components/AnweshaLogo';
import PasswordField, { passwordProblem } from '@/components/account/PasswordField';
import Field from '@/components/ui/Field';
import { card, control, primary } from '@/components/ui/styles';
import { useAuth } from '@/context/AuthContext';
import { errorText } from '@/lib/format';
import Select from '@/components/ui/Select';
import DateField from '@/components/ui/DateField';

const input = `${control} w-full`;
const USER_TYPES = [['STUDENT', 'Student'], ['NON_STUDENT', 'Not a student'], ['ALUMNI', 'Alumni'], ['FACULTY', 'Faculty']];

function InviteForm() {
  const token = useSearchParams().get('token') || '';
  const [form, setForm] = useState({ full_name: '', password: '', repeated: '', phone_number: '', college_name: '', gender: '', dob: '', user_type: 'STUDENT' });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState(false);
  const set = (name: keyof typeof form) => ({ value: form[name], disabled: busy, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: event.target.value }) });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const wrong = !form.full_name.trim() ? 'Enter your full name.' : passwordProblem(form.password, form.repeated);
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    try {
      const res = await fetch('/api/auth/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token, password: form.password, full_name: form.full_name.trim(), phone_number: form.phone_number.trim() || undefined,
          college_name: form.college_name.trim() || undefined, gender: form.gender || undefined, dob: form.dob || undefined, user_type: form.user_type,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || 'The account could not be set up. The invitation may have ended.');
      setDone(true);
    } catch (err) {
      setProblem(errorText(err, 'The account could not be set up.'));
      setBusy(false);
    }
  };

  if (!token || done) {
    return (
      <div className={`${card} mt-6 p-6 text-center`}>
        <h2 className="text-base font-semibold">{done ? 'Your account is ready' : 'This link is not complete'}</h2>
        <p className="mt-1.5 text-sm text-ink-2">{done ? 'Sign in with your email and the password you just chose.' : 'Open the link in your invitation email again.'}</p>
        <Link href="/login" className={`${primary} mt-5`}>Sign in</Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className={`${card} mt-6 grid gap-4 p-5 sm:grid-cols-2`}>
      {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-800 sm:col-span-2 dark:bg-rose-500/10 dark:text-rose-300">{problem}</p>}
      <Field title="Full name" needed className="sm:col-span-2"><input required autoComplete="name" {...set('full_name')} className={input} /></Field>
      <PasswordField title="Password" hint="At least 8 characters" value={form.password} disabled={busy} onChange={(password) => setForm({ ...form, password })} />
      <PasswordField title="Password again" value={form.repeated} disabled={busy} onChange={(repeated) => setForm({ ...form, repeated })} />
      <Field title="Phone (optional)"><input type="tel" autoComplete="tel" {...set('phone_number')} className={input} /></Field>
      <Field title="College (optional)"><input {...set('college_name')} className={input} /></Field>
      <Field title="Gender (optional)"><Select {...set('gender')} className="w-full"><option value="">Not given</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></Select></Field>
      <Field title="Date of birth (optional)"><DateField {...set('dob')} className="" /></Field>
      <Field title="You are" className="sm:col-span-2"><Select {...set('user_type')} className="w-full">{USER_TYPES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</Select></Field>
      <button type="submit" disabled={busy} className={`${primary} sm:col-span-2`}>{busy ? 'Saving' : 'Set up my account'}</button>
    </form>
  );
}

export default function AcceptInvitePage() {
  const { isDarkMode, toggleTheme } = useAuth();
  const theme = isDarkMode ? 'Light theme' : 'Dark theme';
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-16">
      <button type="button" onClick={toggleTheme} aria-label={theme} data-tip={theme} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2">{isDarkMode ? <FiSun size={18} /> : <FiMoon size={18} />}</button>
      <AnweshaLogo className="h-10 w-10 text-accent-ink" />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">Set up your staff account</h1>
      <p className="mt-1.5 text-sm text-ink-2">You were invited to the Anwesha Admin portal.</p>
      <Suspense fallback={<div className="skeleton mt-6 h-96" />}><InviteForm /></Suspense>
    </main>
  );
}
