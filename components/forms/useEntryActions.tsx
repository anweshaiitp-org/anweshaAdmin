'use client';

import React, { useState } from 'react';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAccess } from '@/context/AccessContext';
import { deleteFormEntry } from '@/lib/festService';
import { errorText } from '@/lib/format';
import type { FormEntry } from '@/types/forms';
import IconButton from '@/components/ui/IconButton';
import { useConfirm } from '@/components/ui/useConfirm';
import EditEntryDialog from './EditEntryDialog';

interface Options { edit?: boolean; remove?: boolean }

/** The edit and delete buttons of the people in a form. `any` says whether the table needs a column for them. */
export function useEntryActions(formId: string, onChanged: () => void) {
  const { can } = useAccess();
  const mayEdit = can('forms:entries:edit');
  const mayDelete = can('forms:entries:delete');
  const [editing, setEditing] = useState<FormEntry | null>(null);
  const [deleting, setDeleting] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  const remove = async (entry: FormEntry) => {
    const yes = await confirm({
      title: 'Delete this entry?',
      body: <><span className="font-medium text-ink">{entry.full_name}</span> loses the pass, stay and events this form gave them. Their account and documents stay. Money is not returned by itself. This cannot be undone.</>,
      action: 'Delete',
    });
    if (!yes) return;
    setDeleting(entry.id);
    try {
      const { notes } = await deleteFormEntry(formId, entry.id);
      toast.success('Entry deleted.');
      if (notes?.length) toast(notes.join('\n'), { duration: 12000 });
      onChanged();
    } catch (err) {
      toast.error(errorText(err, 'The entry could not be deleted.'));
    } finally {
      setDeleting('');
    }
  };

  const buttons = (entry: FormEntry, { edit = true, remove: removable = true }: Options = {}) => (
    <span className="flex justify-end gap-1">
      {mayEdit && edit && <IconButton icon={FiEdit2} label={`Edit ${entry.full_name}`} tone="plain" onClick={() => setEditing(entry)} />}
      {mayDelete && removable && <IconButton icon={FiTrash2} label={`Delete ${entry.full_name}`} tone="danger" disabled={Boolean(deleting)} onClick={() => void remove(entry)} />}
    </span>
  );
  const dialogs = (
    <>
      {confirmDialog}
      {editing && <EditEntryDialog formId={formId} entry={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged(); }} />}
    </>
  );
  return { any: mayEdit || mayDelete, buttons, dialogs };
}
