import React from 'react';
import Link from 'next/link';

export interface BarItem { key: string; label: string; value: number; text: string; note?: string; href?: string }

/** A ranked list with a bar behind each value. The number is always written, so the bar is never the only source. */
export default function BarList({ items, empty = 'Nothing to show yet.' }: { items: BarItem[]; empty?: string }) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-ink-3">{empty}</p>;
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            {item.href ? <Link href={item.href} className="truncate font-medium hover:underline">{item.label}</Link> : <span className="truncate font-medium">{item.label}</span>}
            <span className="shrink-0 tabular-nums">{item.text}{item.note && <span className="ml-2 text-xs text-ink-3">{item.note}</span>}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${item.value > 0 ? Math.max(1.5, (item.value / max) * 100) : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
