import React from 'react';
import Link from 'next/link';

export interface BarItem {
  key: string;
  label: string;
  value: number;
  text: string;
  note?: string;
  href?: string;
  /** The part of `value` that is drawn solid, the rest is drawn light. Give `split` too. */
  done?: number;
}

interface Props {
  items: BarItem[];
  empty?: string;
  /** What a full bar stands for. Without it, the longest bar is full. */
  max?: number;
  /** Names of the solid and the light part. */
  split?: [string, string];
}

/** A ranked list with a bar under each value. The number is always written, so the bar is never the only source. */
export default function BarList({ items, empty = 'Nothing to show yet.', max, split }: Props) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-ink-3">{empty}</p>;
  const full = Math.max(1, max ?? 0, ...items.map((item) => item.value));
  return (
    <div>
      {split && (
        <p className="mb-2.5 flex gap-4 text-xs text-ink-2">
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-[var(--c1)]" />{split[0]}</span>
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-[var(--c1)] opacity-35" />{split[1]}</span>
        </p>
      )}
      <ul className={`-mb-2 space-y-1 ${split ? '' : '-mt-2'}`}>
        {items.map((item, index) => {
          const done = item.done === undefined ? item.value : Math.min(item.done, item.value);
          return (
            <li key={item.key} style={{ '--i': index } as React.CSSProperties} className={`group relative -mx-2 rounded-lg px-2 py-2 ${item.href ? 'transition-colors hover:bg-surface-2/70' : ''}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                {item.href ? <Link href={item.href} className="truncate font-medium after:absolute after:inset-0 after:rounded-lg">{item.label}</Link> : <span className="truncate font-medium">{item.label}</span>}
                <span className="shrink-0 tabular-nums"><span className="font-semibold">{item.text}</span>{item.note && <span className="ml-2 text-xs text-ink-3">{item.note}</span>}</span>
              </div>
              <div aria-hidden className="mt-1.5 h-2 rounded-r-[4px] bg-surface-2">
                {item.value > 0 && (
                  <div className="motion-grow flex h-full gap-0.5 overflow-hidden rounded-r-[4px]" style={{ width: `${Math.max(1.5, (item.value / full) * 100)}%` }}>
                    {done > 0 && <div className="h-full bg-[var(--c1)]" style={{ flex: `${done} 0 0` }} />}
                    {item.value > done && <div className="h-full bg-[var(--c1)] opacity-35" style={{ flex: `${item.value - done} 0 0` }} />}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
