import React from 'react';
import Link from 'next/link';

export interface StatItem { label: string; value: React.ReactNode; note?: React.ReactNode; href?: string }

/** The key numbers of a page in one strip. */
export default function Stats({ items, loading }: { items: StatItem[]; loading?: boolean }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
      {items.map((item) => (
        <div key={item.label} className="relative bg-surface px-4 py-3.5 last:odd:col-span-2 sm:last:odd:col-span-1">
          <dt className="text-xs font-medium text-ink-3">
            {item.href ? <Link href={item.href} className="after:absolute after:inset-0 hover:text-accent-ink">{item.label}</Link> : item.label}
          </dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{loading ? <span className="skeleton block h-6 w-16" /> : item.value}</dd>
          {item.note && !loading && <dd className="mt-0.5 text-xs text-ink-3">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
