'use client';

import React, { useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import toast from 'react-hot-toast';
import { FiPlus, FiUserPlus } from 'react-icons/fi';
import type { CustomFormDetail } from '@/types/forms';
import { useKeptState } from '@/hooks/useKeptState';
import { isPast } from '@/lib/festFormat';
import { errorText, plural } from '@/lib/format';
import { acceptFormApplications } from '@/lib/formService';
import RowsTable from '@/components/entry/RowsTable';
import { COLUMNS, MAX_ROWS, emptyRow, readGender, readRows, rowProblem, type EntryFailure, type EntryRow } from '@/components/entry/entryRows';
import Field from '@/components/ui/Field';
import Section from '@/components/ui/Section';
import { EmptyState } from '@/components/ui/States';
import { area, card, primary, secondary } from '@/components/ui/styles';

/** Registers people for the event of this form. The rows stay until they are added or removed. */
export default function AddPeople({ form, onAdded }: { form: CustomFormDetail; onAdded: () => void }) {
  const [rows, setRows] = useKeptState<EntryRow[]>(`form-people-${form.form_id}`, [emptyRow()]);
  const [failed, setFailed] = useKeptState<EntryFailure[]>(`form-failed-${form.form_id}`, []);
  const [paste, setPaste] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  const left = Math.max(0, Number(form.max_capacity) - Number(form.current_uses));
  const filled = rows.filter((row) => COLUMNS.some((column) => row[column.key].trim()));
  useUnsaved(filled.length > 0 && !busy, { kept: true });
  const closed = !form.is_active ? 'This form is closed. Open it to add people.' : form.expires_at && isPast(form.expires_at) ? 'This form has expired. Set a later closing date to add people.' : left === 0 ? 'All seats of this form are taken.' : '';
  if (closed) return <div className={card}><EmptyState title="No one can be added now">{closed}</EmptyState></div>;

  const problem = (row: EntryRow) => failed.find((item) => item.row === row)?.reason || (checked && filled.includes(row) ? rowProblem(row, false) : '');
  const take = () => {
    const found = readRows(paste);
    if (found.length === 0) { toast.error('No rows were found. Each row needs at least a name and an email.'); return; }
    setRows([...filled, ...found]);
    setPaste('');
  };

  const submit = async () => {
    setChecked(true);
    const most = Math.min(MAX_ROWS, left);
    if (filled.length > most) { toast.error(`${plural(most, 'person', 'people')} can be added now. This list has ${filled.length}.`); return; }
    if (filled.some((row) => rowProblem(row, false))) { toast.error('Correct the marked rows.'); return; }
    setBusy(true);
    try {
      const records = filled.map((row) => ({
        name: row.name.trim(), email: row.email.trim(), phone: row.phone.trim(), aadhar: row.aadhar.replace(/\s/g, ''),
        ...(row.college.trim() ? { college_name: row.college.trim() } : {}), ...(readGender(row.gender) ? { gender: readGender(row.gender) } : {}),
      }));
      const { results } = await acceptFormApplications(form.form_id, records);
      const wrong: EntryFailure[] = (results?.failedRows || []).map(({ record, reason }) => ({
        reason, row: filled.find((row) => row.email.trim() === record?.email && row.name.trim() === record?.name) || { ...emptyRow(), name: record?.name || '', email: record?.email || '', phone: record?.phone || '' },
      }));
      const added = results?.successful || 0;
      setFailed(wrong);
      setRows(wrong.length ? wrong.map((item) => item.row) : [emptyRow()]);
      setChecked(false);
      if (wrong.length) toast.error(`${added} added, ${wrong.length} not. The rows that are left show why.`, { duration: 7000 });
      else toast.success(`${plural(added, 'person', 'people')} added.`);
      if (added) onAdded();
    } catch (error) {
      toast.error(errorText(error, 'The people could not be added.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Section title="Paste a list">
        <Field title="Rows from Excel or Google Sheets" hint={`Order of columns: ${COLUMNS.map((column) => column.title.toLowerCase()).join(', ')}. The last three can be empty.`}>
          <textarea rows={3} value={paste} onChange={(event) => setPaste(event.target.value)} className={`${area} w-full font-mono`} />
        </Field>
        {paste.trim() && <button type="button" onClick={take} className={`${secondary} mt-3`}>Add these rows</button>}
      </Section>
      <Section title={`People (${filled.length}), ${plural(left, 'seat')} left`} flush>
        <RowsTable
          rows={rows}
          problem={problem}
          onChange={(index, row) => setRows(rows.map((item, position) => (position === index ? row : item)))}
          onRemove={(index) => setRows(rows.length > 1 ? rows.filter((_, position) => position !== index) : [emptyRow()])}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
          <button type="button" onClick={() => setRows([...rows, emptyRow()])} disabled={rows.length >= MAX_ROWS} className={secondary}><FiPlus size={15} /> Add a row</button>
          <button type="button" onClick={() => void submit()} disabled={busy || filled.length === 0} className={primary}><FiUserPlus size={15} /> {busy ? 'Adding' : `Add ${plural(filled.length, 'person', 'people')}`}</button>
        </div>
      </Section>
      <p className="text-xs text-ink-3">{form.is_prepaid ? 'They are registered as paid.' : 'They are registered with the payment still open.'} People without an account get one, and their login by email.</p>
    </div>
  );
}
