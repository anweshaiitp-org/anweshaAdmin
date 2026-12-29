'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Tip { text: string; rect: DOMRect; side: 'top' | 'right' }

/**
 * One tooltip for the whole portal. Any element with `data-tip="Name"` shows its name on hover and on keyboard focus.
 * Add `data-tip-side="right"` to open it to the right.
 */
export default function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer = 0;
    let current: HTMLElement | null = null;
    const hide = () => {
      window.clearTimeout(timer);
      current = null;
      setTip(null);
    };
    const show = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerType !== 'mouse') return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-tip]') : null;
      if (target === current) return;
      hide();
      if (!target || !target.dataset.tip) return;
      if (event.type === 'focusin' && !target.matches(':focus-visible')) return;
      current = target;
      timer = window.setTimeout(() => {
        if (!target.isConnected || !target.dataset.tip) return;
        setTip({ text: target.dataset.tip, rect: target.getBoundingClientRect(), side: target.dataset.tipSide === 'right' ? 'right' : 'top' });
      }, 180);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') hide(); };
    document.addEventListener('pointerover', show);
    document.addEventListener('focusin', show);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', hide, true);
    return () => {
      hide();
      document.removeEventListener('pointerover', show);
      document.removeEventListener('focusin', show);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', hide, true);
    };
  }, []);

  // Placed after measuring, so it never leaves the screen
  useLayoutEffect(() => {
    const element = bubble.current;
    if (!tip || !element) return;
    const { width, height } = element.getBoundingClientRect();
    const { rect } = tip;
    let left = rect.left + rect.width / 2 - width / 2;
    let top = rect.top - height - 8;
    if (tip.side === 'right') {
      left = rect.right + 10;
      top = rect.top + rect.height / 2 - height / 2;
    } else if (top < 8) top = rect.bottom + 8;
    element.style.left = `${Math.max(8, Math.min(left, window.innerWidth - width - 8))}px`;
    element.style.top = `${Math.max(8, top)}px`;
    element.style.opacity = '1';
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={bubble}
      role="tooltip"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed z-[200] max-w-64 rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white shadow-lg dark:bg-gray-100 dark:text-gray-900"
    >
      {tip.text}
    </div>
  );
}
