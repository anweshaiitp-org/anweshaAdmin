'use client';

import React, { useMemo } from 'react';
import type { AdminWorkshop, WorkshopMode, WorkshopRegistration, WorkshopRegistrationStatus } from '@/types/workshops';
import EmptyOrders from '../orders/EmptyOrders';
import OrdersToolbar from '../orders/OrdersToolbar';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { control } from '@/components/ui/styles';
import { useUrlState } from '@/hooks/useUrlState';
import { festCard } from '../styles';
import WorkshopRegistrationsTable from './WorkshopRegistrationsTable';
import {
  REGISTRATION_STATUS_LABELS,
  WORKSHOP_MODE_LABELS,
  WORKSHOP_MODES,
  exportRegistrationsCsv,
  filterRegistrations,
  type RegistrationFilters
} from './workshopUtils';

interface WorkshopRegistrationsViewProps {
  workshop: AdminWorkshop;
  registrations: WorkshopRegistration[];
  dark: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}

type ModeFilter = WorkshopMode | 'ALL';
type StatusFilter = WorkshopRegistrationStatus | 'ALL';

const MODE_FILTERS: ModeFilter[] = ['ALL', ...WORKSHOP_MODES];
const STATUS_FILTERS: StatusFilter[] = ['ALL', 'CONFIRMED', 'CANCELLED'];

export default function WorkshopRegistrationsView({ workshop, registrations, dark, refreshing, onRefresh }: WorkshopRegistrationsViewProps) {
  const [query, setQuery] = useUrlState('q', '');
  const [mode, setMode] = useUrlState('mode', 'ALL');
  const [status, setStatus] = useUrlState('status', 'ALL');
  const filters = useMemo(() => ({ query, mode, status }) as RegistrationFilters, [query, mode, status]);

  const counts = useMemo(() => {
    const mode: Record<ModeFilter, number> = { ALL: registrations.length, ONLINE: 0, OFFLINE: 0 };
    const status: Record<StatusFilter, number> = { ALL: registrations.length, CONFIRMED: 0, CANCELLED: 0 };
    registrations.forEach((registration) => {
      mode[registration.mode] += 1;
      status[registration.status] += 1;
    });
    return { mode, status };
  }, [registrations]);

  const visible = useMemo(() => filterRegistrations(registrations, filters), [registrations, filters]);
  const [size, setSize] = useRows();
  const list = usePaged(visible, size, { key: `${query}|${mode}|${status}` });
  const filtered = filters.query.trim() !== '' || filters.mode !== 'ALL' || filters.status !== 'ALL';

  return (
    <div className="space-y-4">
      <OrdersToolbar
        query={query}
        onQuery={setQuery}
        placeholder="Name, email, phone, college or ID"
        onRefresh={onRefresh}
        refreshing={refreshing}
        canExport={visible.length > 0}
        onExport={() => exportRegistrationsCsv(workshop, visible)}
        summary={`${visible.length} of ${registrations.length} registration${registrations.length === 1 ? '' : 's'}`}
      >
        <select aria-label="Mode" value={mode} onChange={(event) => setMode(event.target.value)} className={control}>
          {MODE_FILTERS.map((item) => <option key={item} value={item}>{item === 'ALL' ? 'Online and offline' : WORKSHOP_MODE_LABELS[item]} ({counts.mode[item]})</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)} className={control}>
          {STATUS_FILTERS.map((item) => <option key={item} value={item}>{item === 'ALL' ? 'All statuses' : REGISTRATION_STATUS_LABELS[item]} ({counts.status[item]})</option>)}
        </select>
        <RowsSelect value={size} onChange={setSize} />
      </OrdersToolbar>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <EmptyOrders
            title={filtered ? 'No registrations match your filters' : 'No registrations yet'}
            hint={filtered ? 'Try a different search, mode or status.' : 'Participants who register and pay on the website appear here.'}
          />
        ) : (
          <WorkshopRegistrationsTable registrations={list.shown} dark={dark} />
        )}
      </div>
      <Pager {...list.pager} />
    </div>
  );
}
