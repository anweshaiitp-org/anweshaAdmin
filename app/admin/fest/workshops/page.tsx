'use client';

import React, { useCallback, useState } from 'react';
import { FiBookOpen, FiPlus, FiSettings, FiShoppingBag } from 'react-icons/fi';
import type { AdminWorkshop } from '@/types/workshops';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchWorkshops } from '@/lib/festService';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import WorkshopAccessNotice from '@/components/fest/workshops/WorkshopAccessNotice';
import WorkshopEditorModal from '@/components/fest/workshops/WorkshopEditorModal';
import WorkshopsView from '@/components/fest/workshops/WorkshopsView';
import { nextSortOrder, sortWorkshops } from '@/components/fest/workshops/workshopUtils';

interface EditorTarget {
  workshop: AdminWorkshop | null;
}

const loadWorkshops = async () => sortWorkshops((await fetchWorkshops()).workshops || []);

export default function WorkshopsPage() {
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage, isLoading } = useFestAccess();
  const workshops = useFestResource<AdminWorkshop[]>(loadWorkshops, canManage, 'Failed to load workshops');
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const { setData } = workshops;

  const applyUpdate = useCallback(
    (updated: AdminWorkshop) =>
      setData((current) => sortWorkshops((current || []).map((workshop) => (workshop.workshop_id === updated.workshop_id ? updated : workshop)))),
    [setData]
  );

  const handleSaved = useCallback(
    (saved: AdminWorkshop) => {
      setData((current) => {
        const others = (current || []).filter((workshop) => workshop.workshop_id !== saved.workshop_id);
        return sortWorkshops([...others, saved]);
      });
      setEditor(null);
    },
    [setData]
  );

  const openCreate = useCallback(() => setEditor({ workshop: null }), []);
  const openEdit = useCallback((workshop: AdminWorkshop) => setEditor({ workshop }), []);
  const closeEditor = useCallback(() => setEditor(null), []);

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canView) return <Unauthorized />;

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiBookOpen}
        title="Workshops"
        subtitle="Paid two-day workshops, online and offline. Publish them, follow registrations and run the live meeting link."
        refreshing={canManage && workshops.loading}
        onRefresh={canManage ? workshops.reload : undefined}
        links={[
          { href: '/admin/fest', label: 'Fest settings', icon: FiSettings },
          { href: '/admin/fest/orders', label: 'Fest orders', icon: FiShoppingBag }
        ]}
        actions={
          canManage ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-white text-violet-700 hover:bg-violet-50 shadow-md transition-colors cursor-pointer"
            >
              <FiPlus size={16} /> New workshop
            </button>
          ) : undefined
        }
      />

      {canManage ? (
        <WorkshopsView
          dark={dark}
          workshops={workshops.data}
          loading={workshops.loading}
          error={workshops.error}
          onRetry={workshops.reload}
          onCreate={openCreate}
          onEdit={openEdit}
          onUpdated={applyUpdate}
        />
      ) : (
        <WorkshopAccessNotice dark={dark} />
      )}

      {editor && (
        <WorkshopEditorModal
          key={editor.workshop?.workshop_id || 'new'}
          dark={dark}
          workshop={editor.workshop}
          defaultSortOrder={nextSortOrder(workshops.data || [])}
          onClose={closeEditor}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
