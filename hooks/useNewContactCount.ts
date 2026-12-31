import { useEffect, useState } from 'react';
import type { ContactMessage } from '@/types/contact';
import { fetchContactMessages } from '@/lib/contactService';

const COUNT_EVENT = 'contact:new-messages';
const EVERY_MS = 3 * 60_000;

export const publishNewContactCount = (messages: ContactMessage[]) => {
  const count = messages.filter((message) => message.status === 'NEW').length;
  window.dispatchEvent(new CustomEvent<number>(COUNT_EVENT, { detail: count }));
};

/** How many messages nobody has looked at. Asks again while the portal is open, so a new message shows by itself. */
export function useNewContactCount(enabled: boolean) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const onCount = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === 'number') setCount(event.detail);
    };
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      fetchContactMessages().then(({ messages }) => publishNewContactCount(messages)).catch(() => undefined);
    };
    window.addEventListener(COUNT_EVENT, onCount);
    load();
    const timer = window.setInterval(load, EVERY_MS);
    return () => {
      window.removeEventListener(COUNT_EVENT, onCount);
      window.clearInterval(timer);
    };
  }, [enabled]);

  return enabled ? count : 0;
}
