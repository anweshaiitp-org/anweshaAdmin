import React from 'react';
import { FiDownload, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { festGhostButton, festInput } from '../styles';

interface OrdersToolbarProps {
  dark: boolean;
  query: string;
  onQuery: (value: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  refreshing: boolean;
  canExport: boolean;
  summary: React.ReactNode;
  placeholder?: string;
  children?: React.ReactNode;
}

export default function OrdersToolbar({
  dark,
  query,
  onQuery,
  onRefresh,
  onExport,
  refreshing,
  canExport,
  summary,
  placeholder = 'Search order ID, payer email, Anwesha ID, reference…',
  children
}: OrdersToolbarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className={festInput(dark, { icon: true })}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{summary}</span>
          <button type="button" onClick={onExport} disabled={!canExport} className={festGhostButton(dark)}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button type="button" onClick={onRefresh} disabled={refreshing} className={festGhostButton(dark)}>
            <FiRefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
