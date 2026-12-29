import React from 'react';
import { card } from '@/components/ui/styles';

interface StatTileProps {
  dark?: boolean;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ElementType;
  tone?: string;
  onClick?: () => void;
}

export default function StatTile({ label, value, hint, onClick }: StatTileProps) {
  const body = (
    <>
      <span className="block text-xs font-medium text-ink-3">{label}</span>
      <span className="mt-1 block text-xl font-semibold tabular-nums tracking-tight">{value}</span>
      {hint && <span className="mt-0.5 block text-xs text-ink-3">{hint}</span>}
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} className={`${card} px-4 py-3.5 text-left hover:border-line-strong hover:bg-surface-2/60`}>{body}</button>
    : <div className={`${card} px-4 py-3.5`}>{body}</div>;
}
