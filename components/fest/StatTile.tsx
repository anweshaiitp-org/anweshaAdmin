import React from 'react';
import { card } from '@/components/ui/styles';
import CountUp from '@/components/ui/CountUp';
import { count } from '@/lib/format';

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
  const text = typeof value === 'number' ? count(value) : value;
  const body = (
    <>
      <span className="block text-[13px] font-medium text-ink-2">{label}</span>
      <span className="mt-1.5 block text-2xl font-semibold tracking-[-0.02em]">{typeof text === 'string' ? <CountUp text={text} /> : text}</span>
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} className={`${card} p-4 text-left transition-[box-shadow,border-color] hover:border-accent/40 hover:shadow-lift sm:p-5`}>{body}</button>
    : <div className={`${card} p-4 sm:p-5`}>{body}</div>;
}
