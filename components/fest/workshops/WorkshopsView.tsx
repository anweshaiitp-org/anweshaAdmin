'use client';

import React, { useMemo, useState } from 'react';
import { FiBookOpen, FiDollarSign, FiPlus, FiRadio, FiUsers } from 'react-icons/fi';
import type { AdminWorkshop, WorkshopStatus } from '@/types/workshops';
import { formatINR } from '@/lib/festFormat';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '../LoadingBlock';
import StatTile from '../StatTile';
import EmptyOrders from '../orders/EmptyOrders';
import { festCard, festChip, festMuted, festPrimaryButton } from '../styles';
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

function NoWorkshops({ dark, onCreate }: { dark: boolean; onCreate: () => void }) {
  return (
    <div className={`p-12 text-center ${festCard(dark)}`}>
      <FiBookOpen className="mx-auto mb-3 text-violet-500" size={32} />
      <p className="text-base font-semibold">No workshops yet</p>
      <p className={`text-xs mt-1 mb-5 ${festMuted(dark)}`}>Create a workshop as a draft, add its poster, then open registrations when it is ready.</p>
      <button type="button" onClick={onCreate} className={festPrimaryButton}>
        <FiPlus size={16} /> New workshop
      </button>
    </div>
  );
}

export default function WorkshopsView({ dark, workshops, loading, error, onRetry, onCreate, onEdit, onUpdated }: WorkshopsViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('ALL');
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

  if (loading && !workshops) return <LoadingBlock label="Loading workshops…" dark={dark} />;
  if (error && !workshops) return <ErrorState message={error} onRetry={onRetry} />;
  if (!list.length) return <NoWorkshops dark={dark} onCreate={onCreate} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          dark={dark}
          label="Workshops"
          value={list.length}
          hint={`${summary.counts.OPEN} open · ${summary.counts.DRAFT} draft · ${summary.counts.CLOSED} closed`}
          icon={FiBookOpen}
        />
        <StatTile
          dark={dark}
          label="Registrations"
          value={summary.total}
          hint={`${summary.online} online · ${summary.offline} offline`}
          icon={FiUsers}
          tone="sky"
        />
        <StatTile dark={dark} label="Revenue" value={formatINR(summary.revenue)} icon={FiDollarSign} tone="emerald" />
        <StatTile
          dark={dark}
          label="Live now"
          value={summary.live}
          hint={summary.live ? 'Join buttons are enabled' : 'No meeting link is active'}
          icon={FiRadio}
          tone={summary.live ? 'rose' : 'gray'}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-xs font-medium ${festMuted(dark)}`}>Status:</span>
        {STATUS_FILTERS.map((entry) => (
          <button key={entry} type="button" onClick={() => setFilter(entry)} className={festChip(filter === entry, dark)}>
            {entry === 'ALL' ? 'All' : WORKSHOP_STATUS_LABELS[entry]} ({summary.counts[entry]})
          </button>
        ))}
      </div>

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
