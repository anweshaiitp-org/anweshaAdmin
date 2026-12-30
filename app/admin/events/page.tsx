'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { fetchAnalytics } from '@/lib/eventService';
import { exportAllEvents } from '@/lib/exportUtils';
import { count, errorText } from '@/lib/format';
import type { EventAnalytics } from '@/types/events';
import ExportDropdown from '@/components/common/ExportDropdown';
import { words } from '@/components/ui/Badge';
import BarList from '@/components/ui/BarList';
import SplitBar from '@/components/ui/SplitBar';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { ErrorState, PageSkeleton } from '@/components/ui/States';

const NO_VENUE = 'UNASSIGNED_OR_TBA';
const LIST = '/admin/events/list';

export default function EventsOverviewPage() {
  const { can } = useAccess();
  const [data, setData] = useState<EventAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAnalytics();
      if (!res?.analytics) throw new Error('The server sent no statistics.');
      setData(res.analytics);
    } catch (err) {
      setError(errorText(err, 'The event statistics could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  if (!data) return error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton />;

  const ranked = (values: Record<string, number> = {}, name: (value: string) => string = words) =>
    Object.entries(values).sort((a, b) => b[1] - a[1]).map(([key, value]) => ({ key, label: name(key), value, text: count(value) }));
  const withoutVenue = data.venues?.[NO_VENUE] || 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Events"
        onRefresh={() => void load()}
        refreshing={loading}
        actions={
          <>
            <ExportDropdown label="Export all events" onExport={exportAllEvents} />
            {can('events:create') && <IconButton icon={FiPlus} label="New event" tone="primary" href="/admin/events/add" showLabel />}
          </>
        }
      />
      <Stats
        items={[
          { label: 'Events', value: count(data.total_events), note: `${count(data.special_events?.total)} special`, href: LIST },
          { label: 'Visible', value: count(data.status.active), note: `${count(data.status.inactive_hidden)} hidden`, href: `${LIST}?status=active` },
          { label: 'Paid', value: count(data.fee_structure.paid), note: `${count(data.fee_structure.free)} free` },
          { label: 'Team events', value: count(data.participation_type.group), note: `${count(data.participation_type.solo)} single` },
          { label: 'Online', value: count(data.mode.online), note: `${count(data.mode.offline)} on campus` },
          { label: 'Without a venue', value: count(withoutVenue) },
        ]}
      />
      <Section title="What the events are like">
        <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
          <SplitBar title="Visible and hidden events" left={{ label: 'visible', value: data.status.active }} right={{ label: 'hidden', value: data.status.inactive_hidden }} />
          <SplitBar title="Paid and free events" left={{ label: 'paid', value: data.fee_structure.paid }} right={{ label: 'free', value: data.fee_structure.free }} />
          <SplitBar title="Team and single events" left={{ label: 'for teams', value: data.participation_type.group }} right={{ label: 'single', value: data.participation_type.solo }} />
          <SplitBar title="Events on campus and online" left={{ label: 'on campus', value: data.mode.offline }} right={{ label: 'online', value: data.mode.online }} />
        </div>
      </Section>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Section title="Events by category"><BarList items={ranked(data.categories).map((item) => ({ ...item, href: `${LIST}?tag=${encodeURIComponent(item.key)}` }))} /></Section>
        <Section title="Events by venue"><BarList items={ranked(data.venues, (name) => (name === NO_VENUE ? 'No venue yet' : name)).slice(0, 12)} /></Section>
      </div>
    </div>
  );
}
