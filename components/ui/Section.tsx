import React from 'react';
import { card } from './styles';

/** A titled block of a page. `flush` is for tables, which reach the edges. */
export default function Section({ title, action, children, flush, className = '' }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={`${card} ${flush ? 'overflow-hidden' : ''} ${className}`}>
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  );
}
