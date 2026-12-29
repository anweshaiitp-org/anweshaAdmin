'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { visits } from '@/hooks/useGoBack';
import { arrival, rememberPlace } from '@/lib/places';

const spot = () => `scroll:${window.location.pathname}${window.location.search}`;

/** How long a restored position must hold before it counts: lists change their height while they load. */
const SETTLED_MS = 900;
const GIVE_UP_MS = 6000;

/**
 * Puts the page back where it was when someone returns to it. The list may still be loading at that moment, so it
 * holds the position until the page is quiet, and lets go as soon as the person scrolls, clicks or types.
 */
export function ScrollKeeper() {
  const path = usePathname();
  const shown = useRef(path);
  const arrived = useRef(0);
  const returning = useRef(false);
  const release = useRef<(() => void) | null>(null);
  const first = useRef(true);

  const hold = useCallback(() => {
    release.current?.();
    const target = Number(sessionStorage.getItem(spot()) || 0);
    if (target <= 0) return;
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    const start = performance.now();
    let since = 0;
    let frame = 0;
    const stop = () => {
      window.cancelAnimationFrame(frame);
      events.forEach((name) => window.removeEventListener(name, stop));
      release.current = null;
    };
    const step = () => {
      const now = performance.now();
      const room = document.documentElement.scrollHeight - window.innerHeight >= target;
      if (room && Math.abs(window.scrollY - target) > 1) { window.scrollTo(0, target); since = now; }
      if (!room) since = 0; else if (!since) since = now;
      if ((since && now - since > SETTLED_MS) || now - start > GIVE_UP_MS) { stop(); return; }
      frame = window.requestAnimationFrame(step);
    };
    release.current = stop;
    events.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    frame = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const save = () => {
      // Between two pages the address and what is on screen do not belong together
      if (release.current || shown.current !== window.location.pathname) return;
      try { sessionStorage.setItem(spot(), String(Math.round(window.scrollY))); } catch { /* private window */ }
    };
    const onPop = (event: PopStateEvent) => {
      // The router listens too, and may already have shown the page within this same event
      if (arrived.current >= event.timeStamp) { visits.count = Math.max(0, visits.count - 2); hold(); }
      else returning.current = true;
    };
    const before = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('popstate', onPop);
    return () => {
      window.history.scrollRestoration = before;
      window.removeEventListener('scroll', save);
      window.removeEventListener('popstate', onPop);
    };
  }, [hold]);

  useEffect(() => {
    release.current?.();
    shown.current = path;
    arrived.current = performance.now();
    rememberPlace();
    const opened = first.current;
    first.current = false;
    const back = returning.current;
    const restore = opened || back || arrival.restore;
    returning.current = false;
    arrival.restore = false;
    if (!opened) visits.count = back ? Math.max(0, visits.count - 1) : visits.count + 1;
    if (restore) hold();
  }, [path, hold]);

  useEffect(() => () => release.current?.(), []);

  return null;
}

/** A thin line at the top from the click until the next page is there. */
export function RouteProgress() {
  const path = usePathname();
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented && !(event.target instanceof Element)) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.target || link.hasAttribute('download') || link.origin !== window.location.origin) return;
      if (link.pathname !== window.location.pathname) setFrom(window.location.pathname);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  if (from === null || from !== path) return null;
  return <div aria-hidden className="route-progress fixed inset-x-0 top-0 z-[100] h-0.5 bg-accent" />;
}
