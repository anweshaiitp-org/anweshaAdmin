import { useEffect, useState } from 'react';
import type { TeamRequest } from '@/types/fest';
import { fetchTeamRequests } from '@/lib/festService';

const COUNT_EVENT = 'fest:new-team-requests';

export const countNewTeamRequests = (requests: TeamRequest[]) => requests.filter((request) => request.status === 'NEW').length;

export const publishNewTeamRequestCount = (count: number) => {
  window.dispatchEvent(new CustomEvent<number>(COUNT_EVENT, { detail: count }));
};

export function useNewTeamRequestCount(enabled: boolean) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchTeamRequests('NEW')
      .then(({ requests }) => {
        if (active) setCount(requests.length);
      })
      .catch(() => undefined);
    const onCount = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === 'number') setCount(event.detail);
    };
    window.addEventListener(COUNT_EVENT, onCount);
    return () => {
      active = false;
      window.removeEventListener(COUNT_EVENT, onCount);
    };
  }, [enabled]);

  return enabled ? count : 0;
}
