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

export default function Pager({ page, pages, hasNext, busy, onPage, summary }: PagerProps) {
  if (page === 1 && !hasNext && !summary) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <p className="text-sm text-ink-2">{summary}</p>
      <div className="flex items-center gap-2">
        <IconButton icon={FiChevronLeft} label="Previous page" onClick={() => onPage(page - 1)} disabled={page <= 1 || busy} />
        <span className="min-w-16 text-center text-sm tabular-nums text-ink-2">{pages ? `${page} of ${pages}` : `Page ${page}`}</span>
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
