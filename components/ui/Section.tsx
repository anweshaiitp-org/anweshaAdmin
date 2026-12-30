import React from 'react';
import { card } from './styles';

/** A titled block of a page. `flush` is for tables, which reach the edges. */
export default function Section({ title, action, children, flush, className = '' }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={`${card} flex flex-col ${flush ? 'overflow-hidden' : ''} ${className}`}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-5 py-2.5">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div className={flush ? '' : 'flex-1 p-5'}>{children}</div>
    </section>
  );
}
