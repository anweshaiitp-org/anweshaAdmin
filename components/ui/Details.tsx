'use client';

import React, { useState } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import toast from 'react-hot-toast';

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('The browser did not allow copying.');
    }
  };
  return (
    <button type="button" onClick={() => void copy()} aria-label={label} data-tip={copied ? 'Copied' : label} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
      {copied ? <FiCheck size={14} /> : <FiCopy size={14} />}
    </button>
  );
}

export interface DetailItem { label: string; value: React.ReactNode; copy?: string | null; wide?: boolean; hidden?: boolean }

/** Names and values, two in a row where there is room. Empty values show a dash. */
export default function Details({ items }: { items: DetailItem[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
      {items.filter((item) => !item.hidden).map((item) => (
        <div key={item.label} className={`min-w-0 ${item.wide ? 'sm:col-span-2' : ''}`}>
          <dt className="text-xs text-ink-3">{item.label}</dt>
          <dd className="mt-0.5 flex min-h-6 items-center gap-1 break-words text-sm text-ink [overflow-wrap:anywhere]">
            {item.value === undefined || item.value === null || item.value === '' ? '—' : item.value}
            {item.copy && <CopyButton value={item.copy} label={`Copy ${item.label.toLowerCase()}`} />}
          </dd>
        </div>
      ))}
    </dl>
  );
}
