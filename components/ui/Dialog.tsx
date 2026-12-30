'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useUnsaved } from '@/hooks/useUnsaved';
import { button, secondary } from './styles';

const POPUP = '[data-radix-popper-content-wrapper]';
const TYPED = 'textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([inputmode=search])';

interface DialogProps {
  title: string;
  description?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  /** Buttons at the bottom, the main one last. */
  footer?: React.ReactNode;
  wide?: boolean;
  /** A short question: narrow and without lines. */
  compact?: boolean;
  /** While something is being saved, the dialog cannot be closed by accident. */
  busy?: boolean;
}

/**
 * A sheet from the bottom on phones, a window in the middle on larger screens. Once something was typed into its form, closing it by
 * accident (a click outside, Escape, the cross) asks first.
 */
export default function Dialog({ title, description, onClose, children, footer, wide, compact, busy }: DialogProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const popupOpen = useRef(false);
  const [typed, setTyped] = useState(false);
  const [asking, setAsking] = useState(false);
  useUnsaved(typed && !busy);
  const tryClose = () => { if (typed) setAsking(true); else onClose(); };
  useEffect(() => { close.current = busy ? () => undefined : tryClose; });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      // Only the dialog on top listens
      const all = document.querySelectorAll('[role=dialog][aria-modal=true]');
      if (all[all.length - 1] !== panel.current) return;
      const inPopup = document.activeElement?.closest(POPUP);
      // A list or calendar opened from here closes first
      if (event.key === 'Escape') { if (!event.defaultPrevented && !inPopup) close.current(); return; }
      if (inPopup) return;
      if (event.key !== 'Tab' || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled):not([tabindex="-1"]),textarea:not(:disabled)');
      if (items.length === 0) return;
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || !panel.current.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  // Outside of the table row or card that opened it, so it takes over none of their layout
  return <>{createPortal(
    <div className="motion-fade fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-[3px] sm:items-center sm:p-4" onPointerDownCapture={() => { popupOpen.current = document.querySelector(POPUP) !== null; }} onMouseDown={(event) => { if (event.target === event.currentTarget && !popupOpen.current) close.current(); }}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onChange={(event) => { if (!typed && event.target instanceof Element && event.target.matches(TYPED) && event.target.closest('form')) setTyped(true); }}
        className={`motion-dialog flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-line bg-surface text-ink shadow-2xl outline-none sm:rounded-2xl ${compact ? 'sm:max-w-md' : wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
      >
        <header className={`flex items-start justify-between gap-3 px-5 ${compact ? 'pb-1 pt-4' : 'border-b border-line py-4'}`}>
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold">{title}</h2>
            {description && <div className="mt-0.5 text-sm text-ink-2">{description}</div>}
          </div>
          <button type="button" onClick={tryClose} disabled={busy} aria-label="Close" data-tip="Close" className="-mr-2 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink">
            <FiX size={18} />
          </button>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto px-5 ${compact ? 'pb-4 pt-1' : 'py-4'}`}>{children}</div>
        {footer && <footer className={`flex justify-end gap-2 px-5 ${compact ? 'pb-4' : 'border-t border-line py-3'}`}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  )}
  {asking && (
    <Dialog
      compact
      title="Close without saving?"
      onClose={() => setAsking(false)}
      footer={
        <>
          <button type="button" className={secondary} onClick={() => setAsking(false)}>Go on editing</button>
          <button type="button" className={`${button} bg-rose-600 text-white hover:bg-rose-700`} onClick={onClose}>Close</button>
        </>
      }
    >
      <p className="text-sm text-ink-2">What you typed is not saved and will be lost.</p>
    </Dialog>
  )}</>;
}
