'use client';

import { useState } from 'react';
import { useUrlState } from './useUrlState';

export const ROWS = [20, 50, 100];

/** How many rows a page of a table shows. Kept in the address, like the filters. One choice serves every table of a page. */
export function useRows(): [number, (size: number) => void] {
  const [saved, setSize] = useUrlState('show', ROWS[0]);
  return [ROWS.includes(saved) ? saved : ROWS[0], setSize];
}

interface Options {
  /** The filters. When they change, the list starts from its first page again. */
  key?: string;
  /** For pages with several lists or tabs, so that each remembers its own page number. */
  name?: string;
  /** For a table in the middle of a page: do not go to the top. */
  stay?: boolean;
}

/** Shows a list that is already loaded a page at a time. `pager` goes to `Pager` as it is. */
export function usePaged<T>(items: T[], size: number, { key = '', name = '', stay }: Options = {}) {
  const [saved, setPage] = useUrlState(name ? `${name}Page` : 'page', 1);
  const now = `${size}|${key}`;
  const [before, setBefore] = useState(now);
  if (before !== now) {
    setBefore(now);
    setPage(1);
  }
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = before === now ? Math.min(Math.max(1, Math.floor(saved)), pages) : 1;
  return {
    shown: items.slice((page - 1) * size, page * size),
    isLast: page === pages,
    pager: {
      page, pages, hasNext: page < pages,
      onPage: (next: number) => { setPage(next); if (!stay) window.scrollTo({ top: 0 }); },
    },
  };
}
