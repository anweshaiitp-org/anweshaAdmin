'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ROWS, usePaged, useRows } from '@/hooks/usePaged';
import { InnerPager } from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { fetchAllEvents } from '@/lib/eventService';
import { purposeName } from '@/lib/paymentLabels';
import { day, dayTime, rupees } from '@/lib/format';
import type { PaymentRecord } from '@/types/payment';
import type { FullProfile, OwnRegistration } from '@/types/profile';
import PaymentDetailsModal from '@/components/payment/PaymentDetailsModal';
import Badge, { Status } from '@/components/ui/Badge';
import Section from '@/components/ui/Section';
import { rows, td, th, thead } from '@/components/ui/styles';

const Nothing = ({ children }: { children: React.ReactNode }) => <p className="px-4 py-6 text-center text-sm text-ink-3">{children}</p>;

/** Registrations and payments, with the names of the events in place of their IDs. */
export default function ActivitySections({ profile, solo, team, payments, onChanged }: { profile: FullProfile; solo: OwnRegistration[]; team: OwnRegistration[]; payments: PaymentRecord[]; onChanged: () => void }) {
  const { can } = useAccess();
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [open, setOpen] = useState<PaymentRecord | null>(null);
  useEffect(() => {
    let active = true;
    fetchAllEvents().then((events) => { if (active) setNames(new Map(events.map((event) => [event.id, event.name]))); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const nameOf = (id?: string) => (id ? names.get(id) || id : '');
  const when = (item: OwnRegistration) => new Date(item.date_of_registration || item.date_joined || 0).getTime() || 0;
  const registrations = [...solo, ...team].sort((a, b) => when(b) - when(a));
  const [size, setSize] = useRows();
  const events = usePaged(registrations, size, { name: 'events', stay: true });
  const paid = usePaged(payments, size, { name: 'payments', stay: true });
  const choice = (total: number) => total > ROWS[0] && <RowsSelect value={size} onChange={setSize} />;

  return (
    <>
      <Section title={`Registrations (${registrations.length})`} action={choice(registrations.length)} flush>
        {registrations.length === 0 ? <Nothing>Not registered for an event.</Nothing> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Event</th><th className={th}>Payment</th><th className={th}>Attended</th><th className={th}>Registered</th></tr></thead>
              <tbody className={rows}>
                {events.shown.map((item, index) => (
                  <tr key={item.registration_id || index}>
                    <td className={td}>
                      <Link href={item.team_id ? `/admin/registration/team/${encodeURIComponent(item.team_id)}` : `/admin/events/${encodeURIComponent(item.event_id)}`} className="font-medium hover:underline">{nameOf(item.event_id)}</Link>
                      {item.team_id && <span className="ml-2"><Badge>{item.role === 'LEADER' ? 'Team leader' : 'Team member'}</Badge></span>}
                    </td>
                    <td className={td}><Status value={item.payment_status || item.registration_status} /></td>
                    <td className={td}>{item.has_attended ? 'Yes' : 'No'}</td>
                    <td className={`${td} whitespace-nowrap`}>{day(item.date_of_registration || item.date_joined)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <InnerPager {...events.pager} />
      </Section>
      <Section title={`Payments (${payments.length})`} action={choice(payments.length)} flush>
        {payments.length === 0 ? <Nothing>No payments.</Nothing> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Paid for</th><th className={th}>Amount</th><th className={th}>Status</th><th className={th}>Date</th></tr></thead>
              <tbody className={rows}>
                {paid.shown.map((payment) => {
                  const what = <>{names.get(payment.event_id || '') || purposeName(payment.domain)}</>;
                  return (
                    <tr key={payment.paymentId}>
                      <td className={td}>
                        {can('payments:read')
                          ? <button type="button" className="text-left font-medium hover:underline" onClick={() => setOpen({ ...payment, full_name: profile.full_name, anwesha_id: profile.anwesha_id || '', email_id: profile.email_id, phone_number: profile.phone_number, id_card_status: profile.id_card_status })}>{what}</button>
                          : <span className="font-medium">{what}</span>}
                        {names.has(payment.event_id || '') && <span className="block text-xs text-ink-3">{purposeName(payment.domain)}</span>}
                      </td>
                      <td className={`${td} tabular-nums`}>{rupees(payment.amount)}</td>
                      <td className={td}><Status value={payment.payment_status} /></td>
                      <td className={`${td} whitespace-nowrap`}>{dayTime(payment.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <InnerPager {...paid.pager} />
      </Section>
      <PaymentDetailsModal payment={open} onClose={() => setOpen(null)} onChanged={onChanged} />
    </>
  );
}
