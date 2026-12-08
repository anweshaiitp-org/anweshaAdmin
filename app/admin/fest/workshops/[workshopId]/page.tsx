'use client';

import React, { use, useCallback } from 'react';
import { FiArrowLeft, FiUsers } from 'react-icons/fi';
import type { AdminWorkshop, WorkshopRegistrationsResult } from '@/types/workshops';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchWorkshopRegistrations } from '@/lib/festService';
import ErrorState from '@/components/events/ErrorState';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import WorkshopAccessNotice from '@/components/fest/workshops/WorkshopAccessNotice';
import WorkshopRegistrationsView from '@/components/fest/workshops/WorkshopRegistrationsView';
import WorkshopSummaryCard from '@/components/fest/workshops/WorkshopSummaryCard';
import { formatWorkshopDates } from '@/components/fest/workshops/workshopUtils';

export default function WorkshopRegistrationsPage({ params }: { params: Promise<{ workshopId: string }> }) {
  const { workshopId } = use(params);
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage, isLoading } = useFestAccess();

  const loader = useCallback(() => fetchWorkshopRegistrations(workshopId), [workshopId]);
  const resource = useFestResource<WorkshopRegistrationsResult>(loader, canManage, 'Failed to load workshop registrations');
  const { setData } = resource;

  const applyUpdate = useCallback(
    (workshop: AdminWorkshop) => setData((current) => (current ? { ...current, workshop } : current)),
    [setData]
  );

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canView) return <Unauthorized />;

  const data = resource.data;
  const workshop = data?.workshop;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiUsers}
        title={workshop ? workshop.title : 'Workshop registrations'}
        subtitle={
          workshop
            ? `Registrations · ${formatWorkshopDates(workshop.start_date, workshop.end_date)}`
            : 'Everyone registered for this workshop, with their mode and payment'
        }
        refreshing={canManage && resource.loading}
        onRefresh={canManage ? resource.reload : undefined}
        links={[{ href: '/admin/fest/workshops', label: 'All workshops', icon: FiArrowLeft }]}
      />

      {!canManage ? (
        <WorkshopAccessNotice dark={dark} />
      ) : resource.loading && !data ? (
        <LoadingBlock label="Loading registrations…" dark={dark} />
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
