'use client';

import React, { useEffect } from 'react';
import { FiRefreshCw, FiX } from 'react-icons/fi';
import { festMuted } from './styles';

interface FestDrawerProps {
  dark: boolean;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  ariaLabel: string;
  onClose: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  children: React.ReactNode;
}

export function DrawerField({ label, value, dark, mono }: { label: string; value: React.ReactNode; dark: boolean; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <p className={`text-[11px] font-semibold uppercase tracking-wider ${festMuted(dark)}`}>{label}</p>
      <div className={`text-sm font-medium break-words ${mono ? 'font-mono text-xs' : ''}`}>{value || '—'}</div>
    </div>
  );
}

export function DrawerSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-violet-500">{title}</h3>
      {children}
    </section>
  );
}

export default function FestDrawer({ dark, title, subtitle, ariaLabel, onClose, onRefresh, refreshing, children }: FestDrawerProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const iconButton = `p-2 rounded-full cursor-pointer ${dark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`fixed top-0 right-0 h-full w-full max-w-xl z-[60] shadow-2xl flex flex-col ${
          dark ? 'bg-gray-900 border-l border-gray-800 text-white' : 'bg-white border-l border-gray-200 text-gray-900'
        }`}
      >
        <header className={`flex items-center justify-between gap-3 px-6 py-4 border-b ${dark ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="min-w-0">
            <h2 className="text-lg font-bold truncate">{title}</h2>
            {subtitle && <p className={`text-xs font-mono truncate ${festMuted(dark)}`}>{subtitle}</p>}
          </div>
          <div className="flex items-center gap-1">
            {onRefresh && (
              <button type="button" onClick={onRefresh} title="Refresh" className={iconButton}>
                <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              </button>
            )}
            <button type="button" onClick={onClose} title="Close" className={iconButton}>
              <FiX size={20} />
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </>
  );
}
