import React from 'react';
import IconButton from './IconButton';
import { FiRefreshCw } from 'react-icons/fi';

interface PageHeaderProps {
  title: React.ReactNode;
  /** One short line, only when the title alone is not enough. */
  description?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Icon buttons; the main action goes last. */
  actions?: React.ReactNode;
}

/** The top of every page: what it is on the left, what can be done on the right. */
export default function PageHeader({ title, description, onRefresh, refreshing, actions }: PageHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink break-words sm:text-[28px] sm:leading-9">{title}</h1>
        {description && <div className="mt-1 max-w-2xl text-sm text-ink-2">{description}</div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        {onRefresh && <IconButton icon={FiRefreshCw} label="Refresh" onClick={onRefresh} disabled={refreshing} spinning={refreshing} />}
        {actions}
      </div>
    </header>
  );
}
