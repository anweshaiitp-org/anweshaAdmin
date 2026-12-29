import React from 'react';
import Link from 'next/link';
import { FiAlertTriangle } from 'react-icons/fi';
import type { TicketPreview } from '@/types/tickets';
import { formatIST } from '@/lib/festFormat';
import { count, plural } from '@/lib/format';
import Stats from '@/components/ui/Stat';
import { festCard, festDivide, festMuted } from '../fest/styles';

export default function TicketPreviewCard({ preview, dark }: { preview: TicketPreview; dark: boolean }) {
  const { summary, failures } = preview;
  const people = (value: number) => plural(value, 'person', 'people');
  const warnings = [
    summary.missing_signature > 0 && `${people(summary.missing_signature)} cannot get a ticket until you use Reset QR on their page.`,
    summary.without_day > 0 && `${people(summary.without_day)} will be refused at the gate on every day, because their event has no fest day. Set the fest day on the event.`,
    summary.unmoved_passes > 0 && `${people(summary.unmoved_passes)} bought a pass that was sold as an event. The gate does not accept it, so they are not counted here.`
  ].filter((warning): warning is string => Boolean(warning));

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">{people(summary.matched)} in this selection</h2>
        <Stats
          items={[
            { label: 'Get an email now', value: count(summary.to_send) },
            { label: 'Received', value: count(summary.sent), note: summary.queued ? `${count(summary.queued)} on the way` : undefined },
            { label: 'Failed', value: count(summary.failed) },
            { label: 'Never sent', value: count(summary.not_sent), note: summary.awaiting_verification ? `${count(summary.awaiting_verification)} wait for an ID check` : undefined },
            { label: 'Ticket revoked', value: count(summary.revoked) },
          ]}
        />
        {warnings.length > 0 && (
          <ul className="space-y-1.5">
            {warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-300">
                <FiAlertTriangle size={13} className="mt-0.5 shrink-0" /> {warning}
              </li>
            ))}
          </ul>
        )}
      </section>

      {failures.length > 0 && (
        <section className={`p-5 md:p-6 ${festCard(dark)}`}>
          <h2 className="text-base font-semibold text-rose-500">Failed emails</h2>
          {summary.failed > failures.length && <p className={`text-xs mt-1 ${festMuted(dark)}`}>Showing the first {failures.length} of {summary.failed}.</p>}
          <ul className={`mt-3 max-h-80 overflow-y-auto ${festDivide(dark)}`}>
            {failures.map((failure) => (
              <li key={failure.user_id} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm">
                <Link href={`/admin/users/${encodeURIComponent(failure.user_id)}`} className="font-semibold hover:underline">
                  {failure.name} <span className="font-mono text-xs text-ink-3">{failure.anwesha_id}</span>
                </Link>
                <span className={`text-xs sm:text-right ${festMuted(dark)}`}>
                  {failure.error}
                  {failure.failed_at && `, ${formatIST(failure.failed_at)}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
