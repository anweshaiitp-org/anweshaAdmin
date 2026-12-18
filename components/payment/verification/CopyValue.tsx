'use client';

import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiCopy } from 'react-icons/fi';

interface CopyValueProps {
  value: string | null;
  label: string;
  dark: boolean;
  fallback?: string;
}

export default function CopyValue({ value, label, dark, fallback = '—' }: CopyValueProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!value) return <span className={dark ? 'text-gray-500' : 'text-gray-400'}>{fallback}</span>;

  const copy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Could not copy. Select it and copy it manually.');
    }
  };

  return (
    <span className="inline-flex items-center gap-1.5 max-w-full">
      <span className="font-mono text-xs break-all">{value}</span>
      <button
        type="button"
        onClick={(event) => void copy(event)}
        onKeyDown={(event) => event.stopPropagation()}
        title={`Copy ${label.toLowerCase()}`}
        aria-label={`Copy ${label.toLowerCase()}`}
        className={`p-1 rounded-md shrink-0 cursor-pointer transition-colors ${dark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
      >
        {copied ? <FiCheck size={13} className="text-emerald-500" /> : <FiCopy size={13} />}
      </button>
    </span>
  );
}
