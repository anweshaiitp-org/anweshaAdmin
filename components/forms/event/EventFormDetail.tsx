'use client';

import React, { useCallback } from 'react';
import type { Event } from '@/types/events';
import type { CustomFormDetail, FormRegistration } from '@/types/forms';
import { useAccess } from '@/context/AccessContext';
import { useFestResource } from '@/hooks/useFestResource';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchFormRegistrations } from '@/lib/formService';
import { ErrorState, TableSkeleton } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';
import FormHeader from '../FormHeader';
import FormSettings from '../FormSettings';
import AddPeople from './AddPeople';
import FormPeople from './FormPeople';

interface Props { form: CustomFormDetail; event: Event | null; onFormChange: (form: CustomFormDetail) => void; onRefresh: () => void; refreshing: boolean }

export default function EventFormDetail({ form, event, onFormChange, onRefresh, refreshing }: Props) {
  const mayEdit = useAccess().can('forms:manage');
  const [saved, setTab] = useUrlState('tab', 'people');
  const tab = mayEdit ? saved : 'people';
  const load = useCallback(async () => (await fetchFormRegistrations(form.form_id)).registrations || [], [form.form_id]);
  const people = useFestResource<FormRegistration[]>(load, true, 'The registrations could not be loaded.');
  const refresh = () => { onRefresh(); people.reload(); };

  return (
    <div className="space-y-5">
      <FormHeader form={form} event={event} onChange={onFormChange} onRefresh={refresh} refreshing={refreshing || people.loading} />
      {mayEdit && <Tabs label="Parts of this form" value={tab} onChange={setTab} items={[{ value: 'people', label: 'Registrations', count: people.data?.length }, { value: 'add', label: 'Add people' }, { value: 'settings', label: 'Settings' }]} />}
      {tab === 'settings' ? <FormSettings form={form} members={people.data?.length} onSaved={onFormChange} />
        : tab === 'add' ? <AddPeople form={form} onAdded={refresh} />
          : people.data ? <FormPeople formId={form.form_id} people={people.data} onRefresh={people.reload} onChanged={refresh} refreshing={people.loading} />
            : people.error ? <ErrorState message={people.error} onRetry={people.reload} /> : <TableSkeleton />}
    </div>
  );
}
