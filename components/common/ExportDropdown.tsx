'use client';

import React, { useState } from 'react';
import { FiDownload, FiFileText, FiRefreshCw, FiTable } from 'react-icons/fi';
import type { ExportFormat } from '@/lib/exportUtils';
import IconButton from '@/components/ui/IconButton';
import Menu, { MenuItem, MenuLabel } from '@/components/ui/Menu';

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
  const [progress, setProgress] = useState<string | null>(null);

  const run = async (format: ExportFormat) => {
    setProgress('Preparing the file');
    try {
      await onExport(format, setProgress);
    } finally {
      setProgress(null);
    }
  };

  return (
    <>
      <Menu label={label} className="w-48" trigger={<IconButton icon={progress === null ? FiDownload : FiRefreshCw} spinning={progress !== null} label={progress ?? label} disabled={progress !== null} />}>
        <MenuLabel>{label}</MenuLabel>
        {FORMATS.map((format) => <MenuItem key={format.value} icon={format.icon} onSelect={() => void run(format.value)}>{format.name}</MenuItem>)}
      </Menu>
      {progress !== null && <span role="status" className="sr-only">{progress}</span>}
    </>
  );
}
