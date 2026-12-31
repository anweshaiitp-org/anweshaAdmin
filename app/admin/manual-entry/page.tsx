'use client';

import React, { useRef, useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { toast } from 'sonner';
import { FiPlus, FiUpload, FiUserPlus } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { useCaResource } from '@/hooks/useCaResource';
import { useKeptState } from '@/hooks/useKeptState';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { submitManualEntry } from '@/lib/userService';
import { count, errorText, plural, rupees } from '@/lib/format';
import type { Event } from '@/types/events';
import EntryResults from '@/components/entry/EntryResults';
import RowsTable from '@/components/entry/RowsTable';
import { COLUMNS, MAX_ROWS, emptyRow, readGender, readRows, rowProblem, type EntryFailure, type EntryResult, type EntryRow } from '@/components/entry/entryRows';
import Field, { Check } from '@/components/ui/Field';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { area, control, primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

const input = `${control} w-full`;
const loadEvents = async (): Promise<Event[]> => {
  const answers = await Promise.allSettled([fetchEvents(), fetchSpecialEvents()]);
  if (answers.every((item) => item.status === 'rejected')) throw new Error('The events could not be loaded.');
  return answers.flatMap((item) => (item.status === 'fulfilled' ? item.value?.events || [] : []));
};

export default function ManualEntryPage() {
  const { can } = useAccess();
  const mayEvents = can('events:read');
  const { data: events, loading, error, reload } = useCaResource<Event[]>(`entry-events-${mayEvents}`, async () => (mayEvents ? loadEvents() : []), []);
  const [settings, setSettings] = useKeptState('entry-settings', { event: '', amount: '0', college: '', mail: true, stay: false });
  const [rows, setRows] = useKeptState<EntryRow[]>('entry-rows', [emptyRow()]);
  const [reasons, setReasons] = useKeptState<EntryFailure[]>('entry-failed', []);
  const [added, setAdded] = useKeptState<EntryResult[]>('entry-added', []);
  const [paste, setPaste] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const set = (change: Partial<typeof settings>) => setSettings({ ...settings, ...change });
  const filled = rows.filter((row) => COLUMNS.some((column) => row[column.key].trim()));
  useUnsaved(filled.length > 0 && !busy, { kept: true });
  const problem = (row: EntryRow) =>
    reasons.find((item) => item.row === row)?.reason || (checked && filled.includes(row) ? rowProblem(row, settings.stay) : '');
  const amountValid = settings.amount.trim() !== '' && Number(settings.amount) >= 0;

  const take = (text: string) => {
    const found = readRows(text);
    if (found.length === 0) { toast.error('No rows were found. Each row needs at least a name and an email.'); return; }
    setRows([...filled, ...found]);
    setPaste('');
    toast.success(`${plural(found.length, 'row')} added to the list. Check them below.`);
  };
  const readFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (chosen) take(await chosen.text());
  };

  const submit = async () => {
    setChecked(true);
    if (filled.length === 0) { toast.error('Add at least one person.'); return; }
    if (filled.length > MAX_ROWS) { toast.error(`Up to ${MAX_ROWS} people can be added at once. This list has ${filled.length}.`); return; }
    if (!amountValid) { toast.error('Enter the amount, zero or more.'); return; }
    const wrong = filled.filter((row) => rowProblem(row, settings.stay));
    if (wrong.length > 0) { toast.error(`${plural(wrong.length, 'row')} need${wrong.length === 1 ? 's' : ''} a correction.`); return; }

    setBusy(true);
    try {
      const amount = Number(settings.amount);
      const records = filled.map((row) => ({
        name: row.name.trim(), email: row.email.trim(), phone: row.phone.trim(), aadhar: row.aadhar.replace(/\s/g, '') || undefined,
        college_name: row.college.trim() || settings.college.trim() || undefined, event_id: settings.event || undefined,
        amount_paid: amount, gender: readGender(row.gender) || undefined, accommodation: settings.stay,
      }));
      const response = await submitManualEntry({ records, event_id: settings.event || undefined, amount_paid: amount, accommodation: settings.stay, sendVerificationLink: settings.mail });
      const done: EntryResult[] = response.results?.createdUsers || [];
      const left: EntryFailure[] = (response.results?.failedRows || []).map(({ record, reason }) => ({
        reason, row: { name: record.name || '', email: record.email || '', phone: record.phone || '', aadhar: record.aadhar || '', college: record.college_name || '', gender: record.gender || '' },
      }));
      setAdded([...done, ...added]);
      setReasons(left);
      setRows(left.length > 0 ? left.map((item) => item.row) : [emptyRow()]);
      setChecked(false);
      if (left.length === 0) toast.success(`${plural(done.length, 'person', 'people')} added.`);
      else toast.error(`${done.length} added, ${left.length} not. The rows that are left show why.`, { duration: 7000 });
    } catch (err) {
      toast.error(errorText(err, 'The people could not be added.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Manual entry" onRefresh={reload} refreshing={loading} />

      <Section title="For everyone in this list">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field title="Event" error={error || undefined} hint={mayEvents ? undefined : 'You cannot see events, so only accounts are made.'}>
            <Select value={settings.event} disabled={loading || !mayEvents} onChange={(event) => { const chosen = events.find((item) => item.id === event.target.value); set({ event: event.target.value, amount: String(chosen?.registration_fee ?? 0) }); }} className="w-full">
              <option value="">No event, account only</option>
              {events.map((item) => <option key={item.id} value={item.id}>{item.name} ({rupees(item.registration_fee)})</option>)}
            </Select>
          </Field>
          <Field title="Amount paid, in rupees" needed={Boolean(settings.event)} hint="By each person"><input type="number" min={0} value={settings.amount} disabled={!settings.event} onChange={(event) => set({ amount: event.target.value })} className={input} /></Field>
          <Field title="College" hint="For rows without a college"><input value={settings.college} onChange={(event) => set({ college: event.target.value })} className={input} /></Field>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-8">
          <Check title="Ask for ID documents by email" checked={settings.mail} onChange={(mail) => set({ mail })} />
          <Check title="Includes a stay" hint="Needs the gender of each person" checked={settings.stay} onChange={(stay) => set({ stay })} />
        </div>
      </Section>

      <Section title="Bring in a list" action={<><input ref={file} type="file" accept=".csv,.tsv,.txt" onChange={(event) => void readFile(event)} className="hidden" /><button type="button" onClick={() => file.current?.click()} className={secondary}><FiUpload size={15} /> Open CSV</button></>}>
        <Field title="Paste rows from Excel or Google Sheets" hint={`Order of columns: ${COLUMNS.map((column) => column.title.toLowerCase()).join(', ')}. The last three can be empty.`}>
          <textarea rows={3} value={paste} onChange={(event) => setPaste(event.target.value)} placeholder={'Ananya Sen\tananya@example.com\t9876543210'} className={`${area} w-full font-mono`} />
        </Field>
        {paste.trim() && <button type="button" onClick={() => take(paste)} className={`${secondary} mt-3`}>Add these rows</button>}
      </Section>

      <Section title={`People (${count(filled.length)} of ${MAX_ROWS})`} flush action={filled.length > 0 && <button type="button" onClick={() => { setRows([emptyRow()]); setReasons([]); setChecked(false); }} className="text-sm font-medium text-ink-2 hover:text-ink">Clear</button>}>
        <RowsTable
          needsGender={settings.stay}
          rows={rows}
          problem={problem}
          onChange={(index, row) => setRows(rows.map((item, position) => (position === index ? row : item)))}
          onRemove={(index) => setRows(rows.length > 1 ? rows.filter((_, position) => position !== index) : [emptyRow()])}
        />
        <div className="flex items-center justify-between gap-3 border-t border-line p-4">
          <button type="button" onClick={() => setRows([...rows, emptyRow()])} disabled={rows.length >= MAX_ROWS} className={secondary}><FiPlus size={15} /> Add a row</button>
          <button type="button" onClick={() => void submit()} disabled={busy || filled.length === 0} className={primary}><FiUserPlus size={15} /> {busy ? 'Adding' : `Add ${plural(filled.length, 'person', 'people')}`}</button>
        </div>
      </Section>

      {added.length > 0 && <EntryResults people={added} eventName={(id) => events.find((item) => item.id === id)?.name || id} />}
    </div>
  );
}
