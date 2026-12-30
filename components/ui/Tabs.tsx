import React from 'react';

export interface TabItem<T extends string> { value: T; label: string; count?: number; /** Counts that ask for work are coloured. */ alert?: boolean }

/** Views of one page. Keep the chosen one in the address with useUrlState. */
export default function Tabs<T extends string>({ items, value, onChange, label }: { items: TabItem<T>[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2 p-1">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button key={item.value} type="button" role="tab" aria-selected={active} onClick={() => onChange(item.value)} className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-[background-color,color,box-shadow] duration-200 sm:h-8 ${active ? 'bg-surface text-ink shadow-md dark:bg-line-strong/70' : 'text-ink-2 hover:text-ink'}`}>
            {item.label}
            {item.count !== undefined && item.count > 0 && <span className={`rounded-md px-1.5 text-xs font-semibold tabular-nums ${item.alert ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300' : active ? 'bg-surface-2 text-ink-2' : 'bg-line text-ink-2'}`}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
