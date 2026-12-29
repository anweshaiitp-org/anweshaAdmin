'use client';

import React, { useMemo } from 'react';
import { FiPlus } from 'react-icons/fi';
import type { AdminWorkshop, WorkshopStatus } from '@/types/workshops';
import { formatINR } from '@/lib/festFormat';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '../LoadingBlock';
import EmptyOrders from '../orders/EmptyOrders';
import Stats from '@/components/ui/Stat';
import { EmptyState } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';
import { useUrlState } from '@/hooks/useUrlState';
import { festCard, festPrimaryButton } from '../styles';
import WorkshopCard from './WorkshopCard';
import { WORKSHOP_STATUS_LABELS, WORKSHOP_STATUSES } from './workshopUtils';

interface WorkshopsViewProps {
  dark: boolean;
  workshops: AdminWorkshop[] | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onCreate: () => void;
  onEdit: (workshop: AdminWorkshop) => void;
  onUpdated: (workshop: AdminWorkshop) => void;
}

type StatusFilter = WorkshopStatus | 'ALL';

const STATUS_FILTERS: StatusFilter[] = ['ALL', ...WORKSHOP_STATUSES];

function NoWorkshops({ onCreate }: { onCreate: () => void }) {
  return (
    <div className={festCard()}>
      <EmptyState title="No workshops yet" action={<button type="button" onClick={onCreate} className={festPrimaryButton}><FiPlus size={16} /> New workshop</button>}>A new workshop starts as a draft. Open it for registration when it is ready.</EmptyState>
    </div>
  );
}

export default function WorkshopsView({ dark, workshops, loading, error, onRetry, onCreate, onEdit, onUpdated }: WorkshopsViewProps) {
  const [savedFilter, setFilter] = useUrlState('status', 'ALL');
  const filter = STATUS_FILTERS.find((entry) => entry === savedFilter) || 'ALL';
  const list = useMemo(() => workshops || [], [workshops]);

  const summary = useMemo(() => {
    const counts: Record<StatusFilter, number> = { ALL: list.length, DRAFT: 0, OPEN: 0, CLOSED: 0 };
    let online = 0;
    let offline = 0;
    let total = 0;
    let revenue = 0;
    let live = 0;
    list.forEach((workshop) => {
      counts[workshop.status] += 1;
      online += workshop.stats.online;
      offline += workshop.stats.offline;
      total += workshop.stats.total;
      revenue += workshop.stats.revenue;
      if (workshop.meeting_live) live += 1;
    });
    return { counts, online, offline, total, revenue, live };
  }, [list]);

  const visible = useMemo(() => (filter === 'ALL' ? list : list.filter((workshop) => workshop.status === filter)), [list, filter]);

  if (loading && !workshops) return <LoadingBlock label="Loading workshops" dark={dark} />;
  if (error && !workshops) return <ErrorState message={error} onRetry={onRetry} />;
  if (!list.length) return <NoWorkshops onCreate={onCreate} />;

  return (
    <div className="space-y-4">
      <Stats
        items={[
          { label: 'Open workshops', value: summary.counts.OPEN, note: summary.live ? `${summary.live} live now` : undefined },
          { label: 'Registrations', value: summary.total, note: `${summary.online} online, ${summary.offline} offline` },
          { label: 'Received', value: formatINR(summary.revenue) },
        ]}
      />
      <Tabs label="Status" value={filter} onChange={setFilter} items={STATUS_FILTERS.map((entry) => ({ value: entry, label: entry === 'ALL' ? 'All' : WORKSHOP_STATUS_LABELS[entry], count: summary.counts[entry] }))} />

      {error && <p className="text-xs font-semibold text-rose-500">Could not refresh the list: {error}</p>}

      {visible.length === 0 ? (
        <div className={`overflow-hidden ${festCard(dark)}`}>
          <EmptyOrders title={`No ${filter === 'ALL' ? '' : `${WORKSHOP_STATUS_LABELS[filter].toLowerCase()} `}workshops`} hint="Pick another status to see the rest." />
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((workshop) => (
            <WorkshopCard key={workshop.workshop_id} workshop={workshop} dark={dark} onEdit={onEdit} onUpdated={onUpdated} />
          ))}
        </div>
      )}
    </div>
  );
}
