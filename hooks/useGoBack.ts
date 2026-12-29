'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';

/** Counted by the shell: how many pages of the portal were opened in this tab before the current one. */
export const visits = { count: 0 };

/** Back to where the person came from, with its filters. Opened from a link, there is no such page: use the parent. */
export function useGoBack(parent: string) {
  const router = useRouter();
  return useCallback(() => {
    if (visits.count > 0) router.back();
    else router.push(parent);
  }, [router, parent]);
}
