import React from 'react';
import { hint as hintClass, label } from './styles';

/** A labelled input with its help text or its error. */
export default function Field({ title, hint, error, children, className = '' }: { title: string; hint?: React.ReactNode; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="block">
        <span className={label}>{title}</span>
        {children}
      </label>
      {error ? <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p> : hint && <p className={hintClass}>{hint}</p>}
    </div>
  );
}

export function Check({ title, hint, checked, onChange, disabled, className = '' }: { title: string; hint?: React.ReactNode; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; className?: string }) {
  return (
    <label className={`flex items-start gap-2.5 text-sm ${disabled ? 'opacity-60' : 'cursor-pointer'} ${className}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
      <span className="font-medium">{title}{hint && <span className={`${hintClass} block font-normal`}>{hint}</span>}</span>
    </label>
  );
}
