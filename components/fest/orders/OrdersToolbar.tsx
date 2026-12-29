import React from 'react';
import { FiDownload, FiRefreshCw } from 'react-icons/fi';
import IconButton from '@/components/ui/IconButton';
import SearchField from '@/components/ui/SearchField';

interface OrdersToolbarProps {
  query: string;
  onQuery: (value: string) => void;
  onRefresh?: () => void;
  onExport: () => void;
  refreshing?: boolean;
  canExport: boolean;
  summary: React.ReactNode;
  placeholder?: string;
  /** More filters, next to the search. */
  children?: React.ReactNode;
}

/** Search, filters and list actions, the same above every fest list. */
export default function OrdersToolbar({ query, onQuery, onRefresh, onExport, refreshing, canExport, summary, placeholder = 'Order, email, Anwesha ID or reference', children }: OrdersToolbarProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField value={query} onChange={onQuery} placeholder={placeholder} className="basis-full sm:max-w-xs sm:basis-auto sm:flex-1" />
        {children}
        <div className="ml-auto flex gap-2">
          <IconButton icon={FiDownload} label="Download as CSV" onClick={onExport} disabled={!canExport} />
          {onRefresh && <IconButton icon={FiRefreshCw} label="Refresh" onClick={onRefresh} disabled={refreshing} spinning={refreshing} />}
        </div>
      </div>
      <p className="text-sm text-ink-2">{summary}</p>
    </div>
  );
}
