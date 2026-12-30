import React from 'react';
import Link from 'next/link';
import CountUp from './CountUp';

export interface StatItem {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  href?: string;
  icon?: React.ElementType;
  /** From 0 to 1: drawn as a thin bar at the bottom. Say in `note` what it is a share of. */
  share?: number;
}

/** The key numbers of a page, one card each. */
export default function Stats({ items, loading }: { items: StatItem[]; loading?: boolean }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(165px,1fr))] sm:gap-4">
      {items.map(({ label, value, note, href, icon: Icon, share }, index) => (
        <div
          key={label}
          style={{ '--i': index } as React.CSSProperties}
          className={`motion-rise relative flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 shadow-card transition-[box-shadow,border-color,translate] duration-200 last:odd:col-span-2 sm:p-5 sm:last:odd:col-span-1 ${href ? 'hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lift' : ''}`}
        >
          <dt className="flex items-start justify-between gap-2 text-[13px] font-medium text-ink-2">
            {href ? <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">{label}</Link> : label}
            {Icon && <span aria-hidden className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"><Icon size={16} /></span>}
          </dt>
          <dd className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
            {loading ? <span className="skeleton block h-8 w-20" /> : typeof value === 'string' ? <CountUp text={value} /> : value}
          </dd>
          {note && !loading && <dd className="relative mt-1 text-xs text-ink-3">{note}</dd>}
          {share !== undefined && !loading && (
            <dd aria-hidden className="mt-auto pt-3">
              <span className="block h-1 overflow-hidden rounded-full bg-accent/12"><span className="motion-grow block h-full rounded-full bg-accent" style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }} /></span>
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
