'use client';

import { useEffect, useRef } from 'react';
import { hasUnsaved, wouldBeLost } from '@/hooks/useUnsaved';
import { useConfirm } from '@/components/ui/useConfirm';

interface NavigateEvent extends Event { navigationType: string; userInitiated: boolean; hashChange: boolean; destination: { key: string } }
interface Navigation extends EventTarget { traverseTo: (key: string) => void }

export const LEAVE_QUESTION = { title: 'Leave without saving?', body: 'What you changed on this page is not saved and will be lost.', action: 'Leave' };

/** Asks before unsaved work is lost: by closing the tab, by a link, or by the Back button of the browser. */
export default function LeaveGuard() {
  const [confirm, dialog] = useConfirm();
  const passing = useRef(false);

  useEffect(() => {
    const onUnload = (event: BeforeUnloadEvent) => { if (hasUnsaved()) event.preventDefault(); };

    const onClick = async (event: MouseEvent) => {
      if (passing.current || !wouldBeLost() || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('a[href], [data-leaves]') : null;
      if (!target) return;
      const pressed = (event.target as Element).closest<HTMLElement>('a, button') || target;
      if (target instanceof HTMLAnchorElement && (target.target || target.hasAttribute('download') || target.origin !== window.location.origin || target.pathname === window.location.pathname)) return;
      // Before every other listener of this click, so no page change begins
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!(await confirm(LEAVE_QUESTION))) return;
      passing.current = true;
      pressed.click();
      passing.current = false;
    };

    // Chrome, Edge and new versions of Safari let a page hold back their Back button
    const navigation = (window as { navigation?: Navigation }).navigation;
    const onNavigate = async (raw: Event) => {
      const event = raw as NavigateEvent;
      if (event.navigationType !== 'traverse' || !event.userInitiated || !event.cancelable || passing.current || !wouldBeLost()) return;
      const { key } = event.destination;
      event.preventDefault();
      if (!(await confirm(LEAVE_QUESTION))) return;
      passing.current = true;
      navigation?.traverseTo(key);
      setTimeout(() => { passing.current = false; }, 500);
    };

    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('click', onClick, true);
    navigation?.addEventListener('navigate', onNavigate);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('click', onClick, true);
      navigation?.removeEventListener('navigate', onNavigate);
    };
  }, [confirm]);

  return dialog;
}
