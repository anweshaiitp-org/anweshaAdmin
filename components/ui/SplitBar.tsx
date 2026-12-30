import React from 'react';
import { paint, percent, textOf, totalOf, type Slice } from './chart';

/** One whole as a single bar. `max` makes several bars comparable: the length then shows the size of each whole. */
export function PartsBar({ slices, max, label }: { slices: Slice[]; max?: number; label: string }) {
  const total = totalOf(slices);
  const summary = slices.map((slice) => `${slice.label} ${textOf(slice)}`).join(', ');
  return (
    <div role="img" aria-label={`${label}: ${summary}`} className="h-2.5 rounded-full bg-surface-2">
      {total > 0 && (
        <div className="motion-grow flex h-full gap-0.5 overflow-hidden rounded-full" style={{ width: `${(total / Math.max(total, max ?? 0)) * 100}%` }}>
          {slices.filter((slice) => slice.value > 0).map((slice) => (
            <span key={slice.key} data-tip={`${slice.label}: ${textOf(slice)} (${percent(slice.value, total)})`} className="block h-full min-w-1 transition-[filter] hover:brightness-110" style={{ flex: `${slice.value} 1 0`, background: paint(slice.color) }} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Legend({ slices }: { slices: Pick<Slice, 'key' | 'label' | 'color'>[] }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
      {slices.map((slice) => (
        <span key={slice.key} className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: paint(slice.color) }} />{slice.label}</span>
      ))}
    </p>
  );
}

/** Two halves of one whole, each named with its number at its own end. */
export default function SplitBar({ title, left, right }: { title: string; left: { label: string; value: number }; right: { label: string; value: number } }) {
  const slices: Slice[] = [{ key: 'left', ...left, color: 'c1' }, { key: 'right', ...right, color: 'rest' }];
  const side = (item: { label: string; value: number }) => <><span className="font-semibold tabular-nums text-ink">{item.value.toLocaleString('en-IN')}</span> {item.label}</>;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm text-ink-2"><span>{side(left)}</span><span>{side(right)}</span></div>
      <PartsBar slices={slices} label={title} />
    </div>
  );
}
