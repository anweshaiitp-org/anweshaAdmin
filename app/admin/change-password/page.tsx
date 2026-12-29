'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { useGoBack } from '@/hooks/useGoBack';
import { changeUserPassword } from '@/lib/userService';
import { errorText } from '@/lib/format';
import PasswordField, { passwordProblem } from '@/components/account/PasswordField';
import PageHeader from '@/components/ui/PageHeader';
import { card, primary, secondary } from '@/components/ui/styles';

export default function ChangePasswordPage() {
  const { logout } = useAuth();
  const goBack = useGoBack('/admin/profile');
  const [form, setForm] = useState({ current: '', next: '', repeated: '' });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const wrong = passwordProblem(form.next, form.repeated) || (form.next === form.current ? 'The new password must be different from the current one.' : '');
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    try {
      await changeUserPassword({ current_password: form.current, new_password: form.next });
      toast.success('Password changed. Sign in with the new one.');
      setTimeout(() => void logout(), 1200);
    } catch (err) {
      setProblem(errorText(err, 'The password could not be changed.'));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <PageHeader title="Change password" description="You are signed out everywhere after this." />
      <form onSubmit={submit} className={`${card} space-y-4 p-5`}>
        {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">{problem}</p>}
        <PasswordField title="Current password" current value={form.current} disabled={busy} onChange={(current) => setForm({ ...form, current })} />
        <PasswordField title="New password" hint="At least 8 characters" value={form.next} disabled={busy} onChange={(next) => setForm({ ...form, next })} />
        <PasswordField title="New password again" value={form.repeated} disabled={busy} onChange={(repeated) => setForm({ ...form, repeated })} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={goBack} disabled={busy} className={secondary}>Cancel</button>
          <button type="submit" disabled={busy} className={primary}>{busy ? 'Saving' : 'Change password'}</button>
        </div>
      </form>
    </div>
  );
}
