import React, { useMemo } from 'react';
import type { AdminFestFormDetail } from '@/types/fest';
import { GENDER_LABELS, MEMBER_STATUS_LABELS, MEMBER_STATUSES } from '@/lib/festConstants';
import { count, dayTime, plural, rupees } from '@/lib/format';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { rows, td, th, thead } from '@/components/ui/styles';
import { countMembersByStatus, summarizeAmounts, summarizeBeds } from './festFormStats';

export default function FestFormSummary({ detail, onShowOverdue }: { detail: AdminFestFormDetail; onShowOverdue: () => void }) {
  const members = useMemo(() => countMembersByStatus(detail.members), [detail.members]);
  const amounts = useMemo(() => summarizeAmounts(detail), [detail]);
  const beds = useMemo(() => summarizeBeds(detail.members), [detail.members]);
  const due = detail.form.payment_due_at;

  return (
    <div className="space-y-5">
      <Stats items={MEMBER_STATUSES.map((status) => ({ label: MEMBER_STATUS_LABELS[status], value: count(members[status]) }))} />
      <Stats
        items={[
          { label: 'Paid', value: rupees(amounts.paid) },
          { label: 'To be paid later', value: rupees(amounts.due), note: due ? `Due ${dayTime(due)}` : undefined },
          { label: 'Overdue', value: rupees(amounts.overdue), note: amounts.overdueOrders ? <button type="button" onClick={onShowOverdue} className="font-medium text-accent-ink hover:underline">Show {plural(amounts.overdueOrders, 'order')}</button> : undefined },
          { label: 'In checkout', value: rupees(amounts.inCheckout), note: 'Not paid, beds held' },
          { label: 'To refund', value: rupees(amounts.refund) },
        ]}
      />
      {beds.some((row) => row.booked || row.due || row.pending) && (
        <Section title="Beds" flush>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr>{['For', 'Booked', 'Payment due', 'Asked for', 'Rooms'].map((name) => <th key={name} className={th}>{name}</th>)}</tr></thead>
              <tbody className={rows}>
                {beds.map((row) => (
                  <tr key={row.gender}>
                    <td className={`${td} font-semibold`}>{GENDER_LABELS[row.gender]}</td>
                    <td className={`${td} tabular-nums`}>{row.booked}</td>
                    <td className={`${td} tabular-nums`}>{row.due}</td>
                    <td className={`${td} tabular-nums`}>{row.pending}</td>
                    <td className={td}>{row.rooms.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
