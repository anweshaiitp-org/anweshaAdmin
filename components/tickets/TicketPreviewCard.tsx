import React from 'react';
import Link from 'next/link';
import { FiAlertTriangle } from 'react-icons/fi';
import type { TicketPreview } from '@/types/tickets';
import { formatIST } from '@/lib/festFormat';
import { festCard, festDivide, festInner, festMuted } from '../fest/styles';

export default function TicketPreviewCard({ preview, dark }: { preview: TicketPreview; dark: boolean }) {
  const { summary, failures } = preview;
  const tiles: [string, number, string][] = [
    ['Will get an email now', summary.to_send, 'text-violet-500'],
    ['Received', summary.sent, 'text-emerald-500'],
    ['Being sent', summary.queued, ''],
    ['Failed', summary.failed, summary.failed ? 'text-rose-500' : ''],
    ['Never sent', summary.not_sent, ''],
    ['Waiting for ID check', summary.awaiting_verification, ''],
    ['Ticket revoked', summary.revoked, '']
  ];
  const people = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`;
  const warnings = [
    summary.missing_signature > 0 && `${people(summary.missing_signature)} cannot get a ticket until you use Reset QR on their page.`,
    summary.without_day > 0 && `${people(summary.without_day)} will be refused at the gate on every day, because their event has no fest day. Set the fest day on the event.`,
    summary.unmoved_passes > 0 && `${people(summary.unmoved_passes)} bought a pass that was sold as an event. The gate does not accept it, so they are not counted here.`
  ].filter((warning): warning is string => Boolean(warning));

  return (
    <>
      <section className={`p-5 md:p-6 ${festCard(dark)}`}>
        <h2 className="text-base font-bold">{people(summary.matched)} in this selection</h2>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {tiles.map(([label, value, tone]) => (
            <div key={label} className={`p-3 ${festInner(dark)}`}>
              <dt className={`text-[11px] font-semibold ${festMuted(dark)}`}>{label}</dt>
              <dd className={`text-2xl font-black mt-1 ${tone}`}>{value}</dd>
            </div>
          ))}
        </dl>
        {warnings.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2 text-xs font-medium text-amber-500">
                <FiAlertTriangle size={13} className="mt-0.5 shrink-0" /> {warning}
              </li>
            ))}
          </ul>
        )}
      </section>

      {failures.length > 0 && (
        <section className={`p-5 md:p-6 ${festCard(dark)}`}>
          <h2 className="text-base font-bold text-rose-500">Failed emails</h2>
          {summary.failed > failures.length && <p className={`text-xs mt-1 ${festMuted(dark)}`}>Showing the first {failures.length} of {summary.failed}.</p>}
          <ul className={`mt-3 max-h-80 overflow-y-auto ${festDivide(dark)}`}>
            {failures.map((failure) => (
              <li key={failure.user_id} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm">
                <Link href={`/admin/users/${encodeURIComponent(failure.user_id)}`} className="font-semibold hover:underline">
                  {failure.name} <span className="font-mono text-xs text-violet-500">{failure.anwesha_id}</span>
                </Link>
                <span className={`text-xs sm:text-right ${festMuted(dark)}`}>
                  {failure.error}
                  {failure.failed_at && ` · ${formatIST(failure.failed_at)}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
