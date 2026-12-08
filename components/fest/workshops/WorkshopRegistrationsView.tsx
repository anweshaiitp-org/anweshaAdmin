'use client';

import React, { useMemo, useState } from 'react';
import type { AdminWorkshop, WorkshopMode, WorkshopRegistration, WorkshopRegistrationStatus } from '@/types/workshops';
import EmptyOrders from '../orders/EmptyOrders';
import OrdersToolbar from '../orders/OrdersToolbar';
import { festCard, festChip, festMuted } from '../styles';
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

const INITIAL_FILTERS: RegistrationFilters = { query: '', mode: 'ALL', status: 'ALL' };

export default function WorkshopRegistrationsView({ workshop, registrations, dark, refreshing, onRefresh }: WorkshopRegistrationsViewProps) {
  const [filters, setFilters] = useState<RegistrationFilters>(INITIAL_FILTERS);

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
  const filtered = filters.query.trim() !== '' || filters.mode !== 'ALL' || filters.status !== 'ALL';

  const patchFilters = (patch: Partial<RegistrationFilters>) => setFilters((current) => ({ ...current, ...patch }));

  const muted = festMuted(dark);

  return (
    <div className="space-y-4">
      <OrdersToolbar
        dark={dark}
        query={filters.query}
        onQuery={(query) => patchFilters({ query })}
        placeholder="Search name, email, phone, college, Anwesha ID…"
        onRefresh={onRefresh}
        refreshing={refreshing}
        canExport={visible.length > 0}
        onExport={() => exportRegistrationsCsv(workshop, visible)}
        summary={`${visible.length} of ${registrations.length} registration${registrations.length === 1 ? '' : 's'}`}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-medium ${muted}`}>Mode:</span>
            {MODE_FILTERS.map((mode) => (
              <button key={mode} type="button" onClick={() => patchFilters({ mode })} className={festChip(filters.mode === mode, dark)}>
                {mode === 'ALL' ? 'All' : WORKSHOP_MODE_LABELS[mode]} ({counts.mode[mode]})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-medium ${muted}`}>Status:</span>
            {STATUS_FILTERS.map((status) => (
              <button key={status} type="button" onClick={() => patchFilters({ status })} className={festChip(filters.status === status, dark)}>
                {status === 'ALL' ? 'All' : REGISTRATION_STATUS_LABELS[status]} ({counts.status[status]})
              </button>
            ))}
          </div>
        </div>
      </OrdersToolbar>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <EmptyOrders
            title={filtered ? 'No registrations match your filters' : 'No registrations yet'}
            hint={filtered ? 'Try a different search, mode or status.' : 'Participants who register and pay on the website appear here.'}
          />
        ) : (
          <WorkshopRegistrationsTable registrations={visible} dark={dark} />
        )}
      </div>
    </div>
  );
}
