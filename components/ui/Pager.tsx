import React from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import IconButton from './IconButton';

interface PagerProps {
  /** Counted from 1. */
  page: number;
  /** Unknown for lists that can only be read forwards. */
  pages?: number;
  hasNext: boolean;
  busy?: boolean;
  onPage: (page: number) => void;
  /** For example "1,330 registrations". */
  summary?: React.ReactNode;
}

/** 1 … 4 5 6 … 12, with 0 for a gap. */
const steps = (page: number, pages: number): number[] => {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((item) => item >= 1 && item <= pages).sort((a, b) => a - b);
  return shown.flatMap((item, index) => {
    const gap = index ? item - shown[index - 1] : 1;
    return gap === 1 ? [item] : gap === 2 ? [item - 1, item] : [0, item];
  });
};

export default function Pager({ page, pages, hasNext, busy, onPage, summary }: PagerProps) {
  if (page === 1 && !hasNext && !summary) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <p className="text-sm text-ink-2">{summary}</p>
      <div className="flex shrink-0 items-center gap-1.5">
        <IconButton icon={FiChevronLeft} label="Previous page" onClick={() => onPage(page - 1)} disabled={page <= 1 || busy} />
        <span className={`min-w-16 text-center text-sm tabular-nums text-ink-2 ${pages && pages > 1 ? 'md:hidden' : ''}`}>{pages ? `${page} of ${pages}` : `Page ${page}`}</span>
        {pages && pages > 1 && (
          <span className="hidden items-center gap-1 md:flex">
            {steps(page, pages).map((item, index) => (item === 0
              ? <span key={`gap${index}`} aria-hidden className="w-6 text-center text-sm text-ink-3">…</span>
              : <button key={item} type="button" aria-label={`Page ${item}`} aria-current={item === page ? 'page' : undefined} disabled={busy || item === page} onClick={() => onPage(item)} className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium tabular-nums ${item === page ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-50'}`}>{item}</button>))}
          </span>
        )}
        <IconButton icon={FiChevronRight} label="Next page" onClick={() => onPage(page + 1)} disabled={!hasNext || busy} />
      </div>
    </nav>
  );
}

/** Under a table that sits in a `flush` section. */
export function InnerPager(props: PagerProps) {
  if (props.page === 1 && !props.hasNext) return null;
  return <div className="border-t border-line px-4 py-2"><Pager {...props} /></div>;
}
