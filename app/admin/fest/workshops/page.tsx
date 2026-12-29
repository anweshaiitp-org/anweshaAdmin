'use client';

import React, { useCallback, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import type { AdminWorkshop } from '@/types/workshops';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchWorkshops } from '@/lib/festService';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import { NoAccess } from '@/components/ui/States';
import WorkshopEditorModal from '@/components/fest/workshops/WorkshopEditorModal';
import WorkshopsView from '@/components/fest/workshops/WorkshopsView';
import { nextSortOrder, sortWorkshops } from '@/components/fest/workshops/workshopUtils';

interface EditorTarget {
  workshop: AdminWorkshop | null;
}

const loadWorkshops = async () => sortWorkshops((await fetchWorkshops()).workshops || []);

export default function WorkshopsPage() {
  const { isDarkMode: dark } = useAuth();
  const { canManage } = useFestAccess();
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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workshops"
        refreshing={canManage && workshops.loading}
        onRefresh={canManage ? workshops.reload : undefined}
        actions={canManage && <IconButton icon={FiPlus} label="New workshop" tone="primary" onClick={openCreate} showLabel />}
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
        <NoAccess permission="fest:manage" />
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
