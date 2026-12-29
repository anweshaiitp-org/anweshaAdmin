'use client';

import React, { useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import Field from '@/components/ui/Field';
import { control } from '@/components/ui/styles';

/** The longest password that the backend can store safely. */
export const MAX_PASSWORD_BYTES = 72;
export const passwordProblem = (password: string, repeated: string) =>
  password.length < 8 ? 'The new password needs at least 8 characters.'
    : new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES ? 'The new password is too long.'
      : password !== repeated ? 'The two new passwords are different.' : '';

export default function PasswordField({ title, hint, value, onChange, current, disabled }: { title: string; hint?: string; value: string; onChange: (value: string) => void; current?: boolean; disabled?: boolean }) {
  const [visible, setVisible] = useState(false);
  const name = visible ? 'Hide password' : 'Show password';
  return (
    <Field title={title} needed hint={hint}>
      <span className="relative block">
        <input type={visible ? 'text' : 'password'} required autoComplete={current ? 'current-password' : 'new-password'} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={`${control} w-full pr-10`} />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={name} data-tip={name} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-3 hover:text-ink">{visible ? <FiEyeOff size={16} /> : <FiEye size={16} />}</button>
      </span>
    </Field>
  );
}
