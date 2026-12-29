'use client';

import React, { use, useCallback } from 'react';
import type { AdminWorkshop, WorkshopRegistrationsResult } from '@/types/workshops';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchWorkshopRegistrations } from '@/lib/festService';
import ErrorState from '@/components/events/ErrorState';
import PageHeader from '@/components/ui/PageHeader';
import { NoAccess, TableSkeleton } from '@/components/ui/States';
import WorkshopRegistrationsView from '@/components/fest/workshops/WorkshopRegistrationsView';
import WorkshopSummaryCard from '@/components/fest/workshops/WorkshopSummaryCard';
import { formatWorkshopDates } from '@/components/fest/workshops/workshopUtils';

export default function WorkshopRegistrationsPage({ params }: { params: Promise<{ workshopId: string }> }) {
  const { workshopId } = use(params);
  const { isDarkMode: dark } = useAuth();
  const { canManage } = useFestAccess();

  const loader = useCallback(() => fetchWorkshopRegistrations(workshopId), [workshopId]);
  const resource = useFestResource<WorkshopRegistrationsResult>(loader, canManage, 'Failed to load workshop registrations');
  const { setData } = resource;

  const applyUpdate = useCallback(
    (workshop: AdminWorkshop) => setData((current) => (current ? { ...current, workshop } : current)),
    [setData]
  );

  const data = resource.data;
  const workshop = data?.workshop;

  return (
    <div className="space-y-5">
      <PageHeader
        title={workshop?.title || 'Workshop'}
        description={workshop && formatWorkshopDates(workshop.start_date, workshop.end_date)}
        refreshing={canManage && resource.loading}
        onRefresh={canManage ? resource.reload : undefined}
      />

      {!canManage ? (
        <NoAccess permission="fest:manage" />
      ) : resource.loading && !data ? (
        <TableSkeleton />
      ) : resource.error && !data ? (
        <ErrorState message={resource.error} onRetry={resource.reload} />
      ) : data ? (
        <>
          {resource.error && <p className="text-xs font-semibold text-rose-500">Could not refresh: {resource.error}</p>}
          <WorkshopSummaryCard workshop={data.workshop} dark={dark} onUpdated={applyUpdate} />
          <WorkshopRegistrationsView
            workshop={data.workshop}
            registrations={data.registrations || []}
            dark={dark}
            refreshing={resource.loading}
            onRefresh={resource.reload}
          />
        </>
      ) : null}
    </div>
  );
}
