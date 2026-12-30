'use client';

import React, { useEffect } from 'react';
import { FiRefreshCw, FiX } from 'react-icons/fi';
import IconButton from '@/components/ui/IconButton';

interface FestDrawerProps {
  dark?: boolean;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  ariaLabel: string;
  onClose: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  children: React.ReactNode;
}

export function DrawerField({ label, value, mono }: { label: string; value: React.ReactNode; dark?: boolean; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-ink-3">{label}</p>
      <div className={`mt-0.5 break-words text-sm ${mono ? 'font-mono text-xs' : ''}`}>{value || '—'}</div>
    </div>
  );
}

export function DrawerSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-3"><h3 className="text-sm font-semibold">{title}</h3>{children}</section>;
}

/** Details of one row, beside the list on large screens and over it on phones. */
export default function FestDrawer({ title, subtitle, ariaLabel, onClose, onRefresh, refreshing, children }: FestDrawerProps) {
  useEffect(() => {
    // A dialog opened from here closes first
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented && document.querySelectorAll('[role="dialog"]').length === 1) onClose(); };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <>
      <div className="motion-fade fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px]" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={ariaLabel} className="motion-right fixed inset-y-0 right-0 z-[55] flex w-full max-w-xl flex-col border-l border-line bg-surface text-ink shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">{title}</h2>
            {subtitle && <div className="truncate font-mono text-xs text-ink-3">{subtitle}</div>}
          </div>
          <div className="-mr-2 -mt-1 flex items-center">
            {onRefresh && <IconButton icon={FiRefreshCw} label="Refresh" tone="plain" onClick={onRefresh} spinning={refreshing} />}
            <IconButton icon={FiX} label="Close" tone="plain" onClick={onClose} />
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </>
  );
}
