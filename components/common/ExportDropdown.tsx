'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FiDownload, FiFileText, FiRefreshCw, FiTable } from 'react-icons/fi';
import type { ExportFormat } from '@/lib/exportUtils';
import IconButton from '@/components/ui/IconButton';

const FORMATS: { value: ExportFormat; name: string; icon: React.ElementType }[] = [
  { value: 'csv', name: 'CSV', icon: FiTable },
  { value: 'excel', name: 'Excel', icon: FiTable },
  { value: 'pdf', name: 'PDF', icon: FiFileText },
];

interface ExportDropdownProps {
  label?: string;
  onExport: (format: ExportFormat, onProgress: (message: string) => void) => Promise<void>;
}

export default function ExportDropdown({ label = 'Export', onExport }: ExportDropdownProps) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = async (format: ExportFormat) => {
    setOpen(false);
    setProgress('Preparing the file');
    try {
      await onExport(format, setProgress);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div ref={root} className="relative">
      <IconButton icon={progress === null ? FiDownload : FiRefreshCw} spinning={progress !== null} label={progress ?? label} onClick={() => setOpen((value) => !value)} disabled={progress !== null} />
      {progress !== null && <span role="status" className="sr-only">{progress}</span>}
      {open && (
        <div role="menu" aria-label={label} className="absolute right-0 z-40 mt-2 w-48 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-xl">
          <p className="px-3 py-1.5 text-xs text-ink-3">{label}</p>
          {FORMATS.map((format) => (
            <button key={format.value} role="menuitem" type="button" onClick={() => void run(format.value)} className="flex w-full items-center gap-2.5 px-3 py-2 text-sm hover:bg-surface-2">
              <format.icon size={15} className="text-ink-3" aria-hidden /> {format.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
