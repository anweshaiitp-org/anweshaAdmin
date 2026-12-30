'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiCalendar, FiCheckCircle, FiClipboard, FiClock, FiCreditCard, FiStar } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import { InnerPager } from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchDashboardStats } from '@/lib/registrationService';
import { exportAllRegistrations } from '@/lib/exportUtils';
import { count, errorText, rupees } from '@/lib/format';
import type { DashboardStatsResponse, EventWiseStat } from '@/types/registration';
import ExportDropdown from '@/components/common/ExportDropdown';
import Badge, { words } from '@/components/ui/Badge';
import BarList from '@/components/ui/BarList';
import Donut from '@/components/ui/Donut';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { ErrorState, PageSkeleton } from '@/components/ui/States';
import { rows, td, th, thead } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

const listOf = (event: EventWiseStat) => `/admin/registration/events?eventId=${encodeURIComponent(event.event_id)}`;

export default function RegistrationOverviewPage() {
  const { can } = useAccess();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [kind, setKind] = useUrlState('kind', 'ALL');
  const [size, setSize] = useRows();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDashboardStats();
      if (!res?.global_stats || !Array.isArray(res.event_wise_stats)) throw new Error('The server sent no statistics.');
      setStats(res);
    } catch (err) {
      setError(errorText(err, 'The statistics could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const byRegistrations = [...(stats?.event_wise_stats || [])].sort((a, b) => b.total_registrations - a.total_registrations);
  const list = usePaged(byRegistrations.filter((event) => kind === 'ALL' || (kind === 'SPECIAL') === Boolean(event.is_special)), size, { key: kind, stay: true });

  if (!stats) return error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton />;

  const totals = stats.global_stats;
  const events = stats.event_wise_stats;
  const paidShare = totals.total_registrations ? Math.round((totals.paid / totals.total_registrations) * 100) : 0;
  const byRevenue = events.filter((event) => event.revenue > 0).sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-5">
      <PageHeader title="Registrations" onRefresh={() => void load()} refreshing={loading} actions={can('registrations:export') && <ExportDropdown label="Export all registrations" onExport={exportAllRegistrations} />} />

      <Stats
        items={[
          { label: 'Registrations', value: count(totals.total_registrations), href: '/admin/registration/events', icon: FiClipboard },
          { label: 'Paid', value: count(totals.paid), note: `${paidShare}% of all`, share: paidShare / 100, href: '/admin/registration/events?payment_status=PAID', icon: FiCheckCircle },
          { label: 'Not paid', value: count(totals.unpaid), icon: FiClock },
          { label: 'Revenue', value: rupees(totals.revenue), icon: FiCreditCard },
          { label: 'Special events', value: count(totals.special_event_registrations), note: rupees(totals.special_event_revenue), icon: FiStar },
          { label: 'Events', value: count(totals.solo_event_count + totals.team_event_count), note: `${totals.solo_event_count} single, ${totals.team_event_count} team`, icon: FiCalendar },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Most registrations" className="lg:row-span-2">
          <BarList split={['Paid', 'Not paid']} items={byRegistrations.slice(0, 8).map((event) => ({ key: event.event_id, label: event.event_name, value: event.total_registrations, text: count(event.total_registrations), note: `${count(event.paid)} paid`, done: event.paid, href: listOf(event) }))} />
        </Section>
        <Section title="Paid and not paid">
          <Donut slices={[{ key: 'paid', label: 'Paid', value: totals.paid, color: 'good', href: '/admin/registration/events?payment_status=PAID' }, { key: 'unpaid', label: 'Not paid', value: totals.unpaid, color: 'wait' }]} center={{ value: `${paidShare}%`, label: 'paid' }} empty="No registrations yet." />
        </Section>
        <Section title="Most revenue">
          <BarList items={byRevenue.slice(0, 5).map((event) => ({ key: event.event_id, label: event.event_name, value: event.revenue, text: rupees(event.revenue), note: `fee ${rupees(event.fee)}`, href: listOf(event) }))} empty="No paid registrations yet." />
        </Section>
      </div>

      {totals.zero_reg_events?.length > 0 && (
        <Section title={`No registrations yet (${totals.zero_reg_events.length})`}>
          <div className="flex flex-wrap gap-1.5">{totals.zero_reg_events.map((name) => <Badge key={name}>{name}</Badge>)}</div>
        </Section>
      )}

      <Section
        title="Every event"
        flush
        action={
          <span className="flex gap-2">
          <Select aria-label="Which events" value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="ALL">All events</option>
            <option value="SPECIAL">Special events</option>
            <option value="REGULAR">Other events</option>
          </Select>
          <RowsSelect value={size} onChange={setSize} />
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={thead}>
              <tr><th className={th}>Event</th><th className={th}>Type</th><th className={th}>Fee</th><th className={th}>Registrations</th><th className={th}>Paid</th><th className={th}>Not paid</th><th className={th}>Revenue</th></tr>
            </thead>
            <tbody className={rows}>
              {list.shown.map((event) => (
                <tr key={event.event_id} className="hover:bg-surface-2/60">
                  <td className={td}>
                    <Link href={listOf(event)} className="font-semibold hover:underline">{event.event_name}</Link>
                    <span className="ml-2 inline-flex gap-1">{event.is_special && <Badge tone="brand">{words(event.special_event_type) || 'Special'}</Badge>}{!event.is_active && <Badge>Hidden</Badge>}</span>
                  </td>
                  <td className={td}>{event.type === 'team' ? 'Team' : 'Single'}</td>
                  <td className={td}>{event.fee ? rupees(event.fee) : 'Free'}</td>
                  <td className={td}>{count(event.total_registrations)}</td>
                  <td className={td}>{count(event.paid)}</td>
                  <td className={td}>{count(event.unpaid)}</td>
                  <td className={td}>{rupees(event.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <InnerPager {...list.pager} />
      </Section>
    </div>
  );
}
