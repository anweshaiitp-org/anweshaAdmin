'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiFileText, FiPlus } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useFestResource } from '@/hooks/useFestResource';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchAllEvents } from '@/lib/eventService';
import { FORM_TYPE_LABELS, FORM_TYPES } from '@/lib/festConstants';
import { count, errorText } from '@/lib/format';
import { fetchForms, updateForm } from '@/lib/formService';
import type { Event } from '@/types/events';
import type { CustomFormSummary } from '@/types/forms';
import CreateFormModal from '@/components/forms/CreateFormModal';
import FormsTableRow from '@/components/forms/FormsTableRow';
import ShareFormModal from '@/components/forms/ShareFormModal';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, control, rows, th, thead } from '@/components/ui/styles';

const loadForms = async () => (await fetchForms()).forms || [];

export default function FormsPage() {
  const router = useRouter();
  const { can } = useAccess();
  const mayEdit = can('forms:manage');
  const [creating, setCreating] = useState(false);
  const [sharing, setSharing] = useState<CustomFormSummary | null>(null);
  const forms = useFestResource<CustomFormSummary[]>(loadForms, true, 'The forms could not be loaded.');
  const events = useFestResource<Event[]>(fetchAllEvents, creating, 'The events could not be loaded.');
  const [query, setQuery] = useUrlState('q', '');
  const [type, setType] = useUrlState('type', '');
  const [state, setState] = useUrlState('state', '');

  const list = useMemo(() => forms.data || [], [forms.data]);
  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    return list.filter((form) =>
      (!text || [form.title, form.event_name, form.target_college, form.form_id, form.leader_email].some((value) => (value || '').toLowerCase().includes(text)))
      && (!type || (form.form_type || 'EVENT') === type)
      && (!state || form.is_active === (state === 'open')));
  }, [list, query, type, state]);

  const toggle = async (form: CustomFormSummary) => {
    try {
      await updateForm(form.form_id, { is_active: !form.is_active });
      forms.setData((current) => (current || []).map((item) => (item.form_id === form.form_id ? { ...item, is_active: !form.is_active } : item)));
      toast.success(form.is_active ? 'Form closed.' : 'Form opened.');
    } catch (error) {
      toast.error(errorText(error, 'The form could not be changed.'));
    }
  };

  const [size, setSize] = useRows();
  const paged = usePaged(shown, size, { key: `${query}|${type}|${state}` });
  const open = list.filter((form) => form.is_active).length;
  return (
    <div className="space-y-5">
      <PageHeader
        title="Forms"
        description={forms.data ? `${count(list.length)} in all, ${count(open)} open` : undefined}
        onRefresh={forms.reload}
        refreshing={forms.loading}
        actions={mayEdit && <IconButton icon={FiPlus} label="New form" tone="primary" showLabel onClick={() => setCreating(true)} />}
      />

      <div className="flex flex-wrap gap-2">
        <SearchField value={query} onChange={setQuery} placeholder="Title, event, college or leader" className="basis-full sm:max-w-xs sm:basis-auto sm:flex-1" />
        <select aria-label="Type" value={type} onChange={(event) => setType(event.target.value)} className={`${control} flex-1 sm:flex-none`}>
          <option value="">All types</option>
          {FORM_TYPES.map((item) => <option key={item} value={item}>{FORM_TYPE_LABELS[item]}</option>)}
        </select>
        <select aria-label="Open or closed" value={state} onChange={(event) => setState(event.target.value)} className={`${control} flex-1 sm:flex-none`}>
          <option value="">Open and closed</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
        <RowsSelect value={size} onChange={setSize} className="flex-1 sm:flex-none" />
      </div>

      {forms.error && !forms.data ? <ErrorState message={forms.error} onRetry={forms.reload} /> : !forms.data ? <TableSkeleton /> : (
        <div className={`${card} overflow-hidden`}>
          {shown.length === 0 ? (
            <EmptyState icon={FiFileText} title={list.length ? 'No form matches' : 'No forms yet'}>{list.length ? 'Change the search or the filters.' : 'A form gives an event, a group or a college its own registration link.'}</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={thead}><tr>{['Form', 'College', 'Seats', 'Fee', 'State'].map((name) => <th key={name} className={th}>{name}</th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead>
                <tbody className={rows}>{paged.shown.map((form) => <FormsTableRow key={form.form_id} form={form} mayEdit={mayEdit} onToggleActive={toggle} onShare={setSharing} />)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Pager {...paged.pager} />

      {creating && <CreateFormModal events={events.data || []} eventsLoading={events.loading} onClose={() => setCreating(false)} onCreated={(form) => router.push(`/admin/forms/${form.form_id}`)} />}
      {sharing && <ShareFormModal form={sharing} onClose={() => setSharing(null)} />}
    </div>
  );
}
