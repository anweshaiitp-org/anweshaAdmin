'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiCreditCard, FiHome, FiClipboard, FiMapPin, FiRefreshCw, FiUsers } from 'react-icons/fi';
import AnweshaLogo from '@/components/AnweshaLogo';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { fetchUserDashboard } from '@/lib/userService';
import { fetchAllRegistrations, fetchDashboardStats } from '@/lib/registrationService';
import { fetchSpecialEvents } from '@/lib/eventService';
import { fetchPaymentList } from '@/lib/paymentService';
import { visibleGroups } from '@/lib/navConfig';
import { count, day, dayTime, errorText, rupees } from '@/lib/format';
import { roleName } from '@/lib/roleNames';
import type { DashboardStatsResponse, GlobalRegistrationItem } from '@/types/registration';
import type { Event } from '@/types/events';
import type { PaymentRecord } from '@/types/payment';
import PaymentDetailsModal from '@/components/payment/PaymentDetailsModal';
import Badge, { Status, words } from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import BarList from '@/components/ui/BarList';
import { percent } from '@/components/ui/chart';
import Donut from '@/components/ui/Donut';
import Section from '@/components/ui/Section';
import Stats, { type StatItem } from '@/components/ui/Stat';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';

interface UserKpis { totalRegistrations?: number; completedProfiles?: number; verifiedAttendees?: number; accommodationDemands?: number }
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

/** The top of the dashboard, on the deep colour of the menu. */
function Banner({ name, onRefresh, refreshing }: { name?: string; onRefresh?: () => void; refreshing: boolean }) {
  const { role } = useAccess();
  const [today] = useState(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' }));
  return (
    <header className="on-navy relative overflow-hidden rounded-3xl px-6 py-7 shadow-lift sm:px-9 sm:py-9">
      <AnweshaLogo aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-80 w-80 text-white/[0.07]" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-blue-200">{today}</p>
          <h1 className="mt-1.5 break-words text-[28px] font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">{name ? `Welcome, ${name}` : 'Dashboard'}</h1>
          {role && <p className="mt-3 inline-block rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-blue-100">{roleName(role)}</p>}
        </div>
        {onRefresh && (
          <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh" data-tip="Refresh" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20 focus-visible:outline-white disabled:opacity-60">
            <FiRefreshCw size={17} aria-hidden className={refreshing ? 'animate-spin' : ''} />
          </button>
        )}
      </div>
    </header>
  );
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

  const wait = <span className="skeleton block h-8 w-20" />;
  const number = (part: { loading: boolean; error?: string }, value?: number) => (part.loading ? wait : part.error && value === undefined ? <span className="text-sm font-medium text-rose-600 dark:text-rose-400">Not loaded</span> : count(value));
  const kpis = users.data?.kpis;
  const totals = stats.data?.global_stats;
  const main = users.data?.gateStats?.MAIN_GATE;

  const items: StatItem[] = [
    ...(seesUsers ? [
      { label: 'Users', value: number(users, kpis?.totalRegistrations), note: kpis && `${count(kpis.verifiedAttendees)} with a verified ID`, icon: FiUsers, href: can('users:read') ? '/admin/users' : undefined },
      { label: 'Inside the main gate', value: number(users, main?.inside), note: main && `${count(main.totalEntries)} entries`, icon: FiMapPin, href: can('users:read') ? '/admin/gate/attendees' : undefined },
      { label: 'Need a stay', value: number(users, kpis?.accommodationDemands), icon: FiHome, href: can('accommodation:*') ? '/admin/accommodation' : undefined },
    ] : []),
    ...(seesRegistrations ? [
      { label: 'Event registrations', value: number(stats, totals?.total_registrations), note: totals && `${count(totals.paid)} paid`, icon: FiClipboard, href: '/admin/registration' },
      { label: 'Event revenue', value: stats.loading ? wait : totals ? rupees(totals.revenue) : number(stats, undefined), icon: FiCreditCard, href: can('payments:analytics') ? '/admin/payment' : undefined },
    ] : []),
  ];

  const everyone = kpis?.totalRegistrations || 0;
  const readiness = [['Profile complete', kpis?.completedProfiles], ['ID verified', kpis?.verifiedAttendees], ['Need a stay', kpis?.accommodationDemands]] as const;
  const popular = [...(stats.data?.event_wise_stats || [])].sort((a, b) => b.total_registrations - a.total_registrations).slice(0, 6);
  const loading = [users, stats, special, recent, payments].some((part) => part.loading);

  const nothing = !seesUsers && !seesRegistrations && !seesPayments && !seesEvents;
  const shortcuts = visibleGroups(can).flatMap((group) => group.items).filter((item) => item.path !== '/admin');

  return (
    <div className="space-y-5">
      <Banner name={user?.name?.split(' ')[0]} onRefresh={nothing ? undefined : refresh} refreshing={loading} />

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

      {(seesRegistrations || seesUsers) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {seesRegistrations && (
            <Section title="Most popular events" className={seesUsers ? 'lg:row-span-2' : ''} action={<Link href="/admin/registration" className={link}>All events</Link>}>
              <Part part={stats}>
                <BarList
                  split={['Paid', 'Not paid']}
                  items={popular.map((event) => ({ key: event.event_id, label: event.event_name, value: event.total_registrations, done: event.paid, text: count(event.total_registrations), note: `${count(event.paid)} paid`, href: `/admin/registration/events?eventId=${encodeURIComponent(event.event_id)}` }))}
                  empty="No registrations yet."
                />
              </Part>
            </Section>
          )}
          {seesRegistrations && (
            <Section title="Event payments">
              <Part part={stats}>
                <Donut
                  slices={[{ key: 'paid', label: 'Paid', value: totals?.paid || 0, color: 'good', href: '/admin/registration/events?payment_status=PAID' }, { key: 'unpaid', label: 'Not paid', value: totals?.unpaid || 0, color: 'wait' }]}
                  center={{ value: percent(totals?.paid || 0, (totals?.paid || 0) + (totals?.unpaid || 0)), label: 'paid' }}
                  empty="No registrations yet."
                />
              </Part>
            </Section>
          )}
          {seesUsers && (
            <Section title="How far users are" action={<Link href="/admin/users/dashboard" className={link}>Statistics</Link>}>
              <Part part={users}>
                <BarList max={everyone} items={readiness.map(([label, value]) => ({ key: label, label, value: value || 0, text: count(value), note: `${percent(value || 0, everyone)} of users` }))} />
              </Part>
            </Section>
          )}
        </div>
      )}

      {seesEvents && (
        <Section title="Special events and passes" flush action={<Link href="/admin/events/list" className={link}>All events</Link>}>
          <Part part={special}>
            {special.data?.length ? (
              <ul className="-mb-px -mr-px grid overflow-hidden sm:grid-cols-2 xl:grid-cols-3">
                {special.data.map((event) => (
                  <li key={event.id} className="relative border-b border-r border-line px-5 py-4 transition-colors hover:bg-surface-2/60">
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
                      <li key={item.registration_id || item.team_id || index} className="relative flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60">
                        <Avatar name={name} />
                        <div className="min-w-0 flex-1">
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
                      <button type="button" onClick={() => setPayment(item)} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-2/60">
                        <Avatar name={item.full_name} />
                        <span className="min-w-0 flex-1">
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
