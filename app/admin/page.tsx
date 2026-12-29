'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { fetchUserDashboard } from '@/lib/userService';
import { fetchAllRegistrations, fetchDashboardStats } from '@/lib/registrationService';
import { fetchSpecialEvents } from '@/lib/eventService';
import { fetchPaymentList } from '@/lib/paymentService';
import { visibleGroups } from '@/lib/navConfig';
import { count, day, dayTime, errorText, rupees } from '@/lib/format';
import type { DashboardStatsResponse, GlobalRegistrationItem } from '@/types/registration';
import type { Event } from '@/types/events';
import type { PaymentRecord } from '@/types/payment';
import PaymentDetailsModal from '@/components/payment/PaymentDetailsModal';
import Badge, { Status, words } from '@/components/ui/Badge';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats, { type StatItem } from '@/components/ui/Stat';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';

interface UserKpis { totalRegistrations?: number; verifiedAttendees?: number; accommodationDemands?: number }
interface Gate { inside?: number; totalEntries?: number }

/** One block of the dashboard: each loads on its own, so one that fails does not hide the others. */
function usePart<T>(allowed: boolean, load: () => Promise<T>, turn: number) {
  const [part, setPart] = useState<{ data?: T; error?: string }>({});
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    load()
      .then((data) => { if (active) setPart({ data }); })
      .catch((error) => { if (active) setPart((previous) => ({ ...previous, error: errorText(error, 'This could not be loaded.') })); });
    return () => { active = false; };
  }, [allowed, load, turn]);
  return { ...part, loading: allowed && !part.data && !part.error };
}

const loadUsers = async () => {
  const res = await fetchUserDashboard<{ kpis?: UserKpis; gateStats?: { MAIN_GATE?: Gate; FEST_ARENA?: Gate } }>();
  return res.data || {};
};
const loadStats = async () => (await fetchDashboardStats()) as DashboardStatsResponse;
const loadSpecial = async () => (await fetchSpecialEvents()).events || [];
const loadRegistrations = async () => (await fetchAllRegistrations(1, 6)).data || [];
const loadPayments = async () => (await fetchPaymentList({ limit: 6 })).payments || [];

const link = 'text-sm font-medium text-accent-ink hover:underline';

function Part({ part, children }: { part: { data?: unknown; error?: string; loading: boolean }; children: React.ReactNode }) {
  if (part.data) return children;
  if (part.error) return <ErrorState message={part.error} compact />;
  return <TableSkeleton rows={5} />;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { can } = useAccess();
  const [turn, setTurn] = useState(0);
  const [payment, setPayment] = useState<PaymentRecord | null>(null);

  const seesUsers = can('dashboard:*');
  const seesRegistrations = can('registrations:read');
  const seesPayments = can('payments:read');
  const seesEvents = can('events:*');

  const users = usePart(seesUsers, loadUsers, turn);
  const stats = usePart(seesRegistrations, loadStats, turn);
  const special = usePart<Event[]>(seesEvents, loadSpecial, turn);
  const recent = usePart<GlobalRegistrationItem[]>(seesRegistrations, loadRegistrations, turn);
  const payments = usePart<PaymentRecord[]>(seesPayments, loadPayments, turn);
  const refresh = useCallback(() => setTurn((value) => value + 1), []);

  const wait = <span className="skeleton block h-6 w-16" />;
  const number = (part: { loading: boolean; error?: string }, value?: number) => (part.loading ? wait : part.error && value === undefined ? <span className="text-sm font-medium text-rose-600 dark:text-rose-400">Not loaded</span> : count(value));
  const kpis = users.data?.kpis;
  const totals = stats.data?.global_stats;
  const main = users.data?.gateStats?.MAIN_GATE;

  const items: StatItem[] = [
    ...(seesUsers ? [
      { label: 'Users', value: number(users, kpis?.totalRegistrations), note: kpis && `${count(kpis.verifiedAttendees)} with a verified ID`, href: can('users:read') ? '/admin/users' : undefined },
      { label: 'Inside the main gate', value: number(users, main?.inside), note: main && `${count(main.totalEntries)} entries`, href: can('users:read') ? '/admin/gate/attendees' : undefined },
      { label: 'Need a stay', value: number(users, kpis?.accommodationDemands), href: can('accommodation:*') ? '/admin/accommodation' : undefined },
    ] : []),
    ...(seesRegistrations ? [
      { label: 'Event registrations', value: number(stats, totals?.total_registrations), note: totals && `${count(totals.paid)} paid`, href: '/admin/registration' },
      { label: 'Event revenue', value: stats.loading ? wait : totals ? rupees(totals.revenue) : number(stats, undefined), href: can('payments:analytics') ? '/admin/payment' : undefined },
    ] : []),
  ];

  const nothing = !seesUsers && !seesRegistrations && !seesPayments && !seesEvents;
  const shortcuts = visibleGroups(can).flatMap((group) => group.items).filter((item) => item.path !== '/admin');

  return (
    <div className="space-y-5">
      <PageHeader title={user?.name ? `Welcome, ${user.name.split(' ')[0]}` : 'Dashboard'} onRefresh={nothing ? undefined : refresh} />

      {items.length > 0 && <Stats items={items} />}

      {nothing && (shortcuts.length > 0 ? (
        <Section title="Your pages">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shortcuts.map((item) => (
              <li key={item.name}><Link href={item.path} className="flex items-center gap-3 rounded-lg border border-line px-3 py-3 text-sm font-medium hover:border-line-strong hover:bg-surface-2"><item.icon size={18} className="text-ink-3" aria-hidden /> {item.name}</Link></li>
            ))}
          </ul>
        </Section>
      ) : <EmptyState title="Your role has no pages yet">Ask a Super Admin to add permissions to it.</EmptyState>)}

      {seesEvents && (
        <Section title="Special events and passes" flush action={<Link href="/admin/events/list" className={link}>All events</Link>}>
          <Part part={special}>
            {special.data?.length ? (
              <ul className="-mb-px -mr-px grid overflow-hidden sm:grid-cols-2 xl:grid-cols-3">
                {special.data.map((event) => (
                  <li key={event.id} className="relative border-b border-r border-line px-4 py-3.5 hover:bg-surface-2/60">
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/admin/events/${encodeURIComponent(event.id)}`} className="truncate font-semibold after:absolute after:inset-0">{event.name}</Link>
                      <Badge tone={event.is_active ? 'good' : 'neutral'}>{event.is_active ? 'Visible' : 'Hidden'}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-ink-2">{words(event.special_event_type) || 'Special'}, {event.registration_fee ? rupees(event.registration_fee) : 'Free'}</p>
                    <p className="mt-0.5 text-xs text-ink-3">Event: {dayTime(event.start_time, 'time not set')}</p>
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No special events yet" />}
          </Part>
        </Section>
      )}

      <div className={`grid items-start gap-5 ${seesRegistrations && seesPayments ? 'xl:grid-cols-2' : ''}`}>
        {seesRegistrations && (
          <Section title="Latest registrations" flush action={<Link href="/admin/registration/events" className={link}>View all</Link>}>
            <Part part={recent}>
              {recent.data?.length ? (
                <ul className="divide-y divide-line">
                  {recent.data.slice(0, 6).map((item, index) => {
                    const team = item.registration_type === 'team';
                    const name = team ? item.team_name : item.full_name;
                    const href = team ? `/admin/registration/team/${encodeURIComponent(item.team_id || '')}` : can('users:details') ? `/admin/users/${encodeURIComponent(item.user_id || item.anwesha_id || '')}` : '';
                    return (
                      <li key={item.registration_id || item.team_id || index} className="relative flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2/60">
                        <div className="min-w-0">
                          {href ? <Link href={href} className="block truncate text-sm font-semibold after:absolute after:inset-0">{name}</Link> : <span className="block truncate text-sm font-semibold">{name}</span>}
                          <p className="truncate text-xs text-ink-2">{item.event_name}{team && ', team'}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <Status value={item.payment_status} />
                          <p className="mt-1 text-xs text-ink-3">{day(item.date_of_registration)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : <EmptyState title="No registrations yet" />}
            </Part>
          </Section>
        )}

        {seesPayments && (
          <Section title="Latest payments" flush action={<Link href="/admin/payment/list" className={link}>View all</Link>}>
            <Part part={payments}>
              {payments.data?.length ? (
                <ul className="divide-y divide-line">
                  {payments.data.slice(0, 6).map((item) => (
                    <li key={item.paymentId}>
                      <button type="button" onClick={() => setPayment(item)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/60">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{item.full_name || item.anwesha_id || item.paymentId}</span>
                          <span className="block truncate text-xs text-ink-2">{words(item.domain)}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums">{rupees(item.amount_paid || item.amount)}</span>
                          <span className="mt-0.5 block"><Status value={item.payment_status} /></span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="No payments yet" />}
            </Part>
          </Section>
        )}
      </div>

      <PaymentDetailsModal payment={payment} onClose={() => setPayment(null)} onChanged={refresh} />
    </div>
  );
}
