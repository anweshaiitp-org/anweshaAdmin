import React from 'react';
import { FiAlertCircle, FiInbox, FiLock, FiRefreshCw } from 'react-icons/fi';
import { permissionLabel, SUPER_ADMIN_ONLY, type Permission } from '@/lib/access';

interface PanelProps { icon: React.ElementType; title: string; children?: React.ReactNode; action?: React.ReactNode; tone?: string; compact?: boolean }

function Panel({ icon: Icon, title, children, action, tone = 'bg-surface-2 text-ink-2', compact }: PanelProps) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 text-center ${compact ? 'py-8' : 'min-h-[50vh] py-12'}`}>
      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${tone}`}><Icon size={24} aria-hidden /></span>
      <h2 className="mt-4 text-base font-semibold text-ink">{title}</h2>
      {children && <div className="mt-1.5 max-w-md text-sm text-ink-2">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Shown in place of a page or a section. The address does not change. */
export function NoAccess({ permission, compact }: { permission?: Permission | Permission[]; compact?: boolean }) {
  const wanted = permission === undefined ? [] : Array.isArray(permission) ? permission : [permission];
  return (
    <Panel icon={FiLock} title="You do not have permission for this" tone="bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" compact={compact}>
      {wanted.includes(SUPER_ADMIN_ONLY)
        ? 'Only a Super Admin can open this page.'
        : wanted.length > 0
          ? <>It needs: <span className="font-medium text-ink">{wanted.map(permissionLabel).join(' or ')}</span>. Ask a Super Admin to add it to your role.</>
          : 'Ask a Super Admin if you need it.'}
    </Panel>
  );
}

export function ErrorState({ message, onRetry, compact }: { message: string; onRetry?: () => void; compact?: boolean }) {
  return (
    <Panel
      icon={FiAlertCircle}
      title="This could not be loaded"
      tone="bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
      compact={compact}
      action={onRetry && (
        <button type="button" onClick={onRetry} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium text-ink hover:border-line-strong">
          <FiRefreshCw size={15} aria-hidden /> Try again
        </button>
      )}
    >
      {message}
    </Panel>
  );
}

export function EmptyState({ title, children, icon = FiInbox, action }: { title: string; children?: React.ReactNode; icon?: React.ElementType; action?: React.ReactNode }) {
  return <Panel icon={icon} title={title} action={action} compact>{children}</Panel>;
}

/** What a page looks like for the moment before its data is there. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-7 w-48" />
        <div className="skeleton h-4 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <div key={item} className="skeleton h-28 !rounded-2xl" />)}
      </div>
      <TableSkeleton />
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-center gap-4 border-b border-line px-4 py-3.5 last:border-0">
          <div className="skeleton h-4 w-1/4" />
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
