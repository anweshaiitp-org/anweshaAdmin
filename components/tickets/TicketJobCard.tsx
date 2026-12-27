import React from 'react';
import { FiAlertTriangle, FiCheckCircle, FiRefreshCw } from 'react-icons/fi';
import type { TicketJob } from '@/types/tickets';
import { formatIST } from '@/lib/festFormat';
import { festCard, festMuted } from '../fest/styles';

export const jobIsRunning = (job: TicketJob | null) => job?.status === 'QUEUED' || job?.status === 'RUNNING';

export default function TicketJobCard({ job, dark }: { job: TicketJob; dark: boolean }) {
  const running = jobIsRunning(job);
  const stopped = job.status === 'FAILED';
  const percent = job.total ? Math.round((job.processed / job.total) * 100) : job.status === 'DONE' ? 100 : 0;
  const Icon = running ? FiRefreshCw : stopped ? FiAlertTriangle : FiCheckCircle;

  return (
    <section className={`p-5 ${festCard(dark)}`} aria-live="polite">
      <div className="flex items-start gap-3">
        <Icon size={20} className={`mt-0.5 shrink-0 ${running ? 'animate-spin text-violet-500' : stopped ? 'text-rose-500' : 'text-emerald-500'}`} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">{running ? 'Sending tickets…' : stopped ? 'Sending stopped' : 'Last sending finished'}</h2>
          <p className={`text-xs mt-0.5 ${festMuted(dark)}`}>Started {formatIST(job.created_at)}</p>
          <div className={`h-2 rounded-full mt-3 overflow-hidden ${dark ? 'bg-gray-700' : 'bg-gray-200'}`}>
            <div className={`h-full transition-all ${stopped ? 'bg-rose-500' : 'bg-violet-500'}`} style={{ width: `${percent}%` }} />
          </div>
          <p className="text-xs mt-2 font-semibold">
            {job.processed} of {job.total} people · {job.queued} emails queued
            {job.skipped > 0 && ` · ${job.skipped} skipped`}
            {job.failed > 0 && <span className="text-rose-500"> · {job.failed} failed</span>}
          </p>
          {stopped && <p className="text-xs mt-1 text-rose-500">{job.error || 'It stopped before the end.'} Send again to the people who have not received it.</p>}
        </div>
      </div>
    </section>
  );
}
