'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { paint, percent, textOf, totalOf, type Slice } from './chart';

/** The gap between two slices, in percent of the ring. */
const GAP = 0.9;

interface Props {
  slices: Slice[];
  /** What the middle says while nothing is pointed at. */
  center: { value: string; label: string };
  empty?: string;
}

/** Parts of one whole. The list beside the ring names every part with its number, so nothing is told by colour alone. */
export default function Donut({ slices, center, empty = 'Nothing to show yet.' }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const total = totalOf(slices);
  if (total <= 0) return <p className="py-6 text-center text-sm text-ink-3">{empty}</p>;

  const drawn = slices.filter((slice) => slice.value > 0);
  const gap = drawn.length > 1 ? GAP : 0;
  const arcs = drawn.map((slice, index) => {
    const start = (totalOf(drawn.slice(0, index)) / total) * 100;
    return { slice, start: start + gap / 2, length: Math.max(0.3, (slice.value / total) * 100 - gap) };
  });
  const shown = drawn.find((slice) => slice.key === active);
  const point = (key: string) => ({ onPointerEnter: () => setActive(key), onPointerLeave: () => setActive(null) });

  return (
    <div className="@container flex h-full flex-col justify-center">
      <div className="flex flex-col items-center gap-6 @sm:flex-row">
        <div className="relative h-44 w-44 shrink-0">
          <svg viewBox="0 0 120 120" aria-hidden className="h-full w-full -rotate-90">
            {arcs.map(({ slice, start, length }, index) => (
              <circle
                key={slice.key}
                cx="60" cy="60" r="50" fill="none" pathLength="100"
                stroke={paint(slice.color)}
                strokeWidth={active === slice.key ? 16 : 13}
                strokeDasharray={`${length} ${100 - length}`}
                strokeDashoffset={-start}
                style={{ '--i': index } as React.CSSProperties}
                className={`motion-arc pointer-events-[stroke] transition-[stroke-width,opacity] duration-200 ${active && active !== slice.key ? 'opacity-30' : ''}`}
                {...point(slice.key)}
              />
            ))}
          </svg>
          <div aria-hidden className="pointer-events-none absolute inset-7 flex flex-col items-center justify-center text-center">
            <span className={`font-semibold tracking-[-0.02em] ${!shown && center.value.length > 7 ? 'text-lg' : 'text-2xl'}`}>{shown ? percent(shown.value, total) : center.value}</span>
            <span className="line-clamp-2 text-xs leading-tight text-ink-3">{shown ? shown.label : center.label}</span>
          </div>
        </div>
        <ul className="w-full min-w-0 flex-1 space-y-0.5">
          {slices.map((slice) => (
            <li key={slice.key} {...point(slice.key)} className={`relative flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors ${active === slice.key ? 'bg-surface-2/80' : ''}`}>
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: paint(slice.color) }} />
              {slice.href
                ? <Link href={slice.href} onFocus={() => setActive(slice.key)} onBlur={() => setActive(null)} className="min-w-0 flex-1 truncate text-ink-2 after:absolute after:inset-0 after:rounded-lg hover:text-ink">{slice.label}</Link>
                : <span className="min-w-0 flex-1 truncate text-ink-2">{slice.label}</span>}
              <span className="font-semibold tabular-nums">{textOf(slice)}</span>
              <span className="w-10 text-right text-xs tabular-nums text-ink-3">{percent(slice.value, total)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
