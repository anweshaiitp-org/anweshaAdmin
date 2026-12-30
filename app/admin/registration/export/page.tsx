'use client';

import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { FiCheck, FiFileText, FiImage, FiList, FiX } from 'react-icons/fi';
import { useCaResource } from '@/hooks/useCaResource';
import { useDebounced } from '@/hooks/useDebounced';
import { usePaged, useRows } from '@/hooks/usePaged';
import { useUrlState } from '@/hooks/useUrlState';
import { downloadFileBlob, generateDossierDocx, generateDossierPdf, type ExportProgress } from '@/lib/dossierExport';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { count, day, errorText, plural } from '@/lib/format';
import { fetchExportPeople, fetchIdLinks } from '@/lib/registrationService';
import type { Event } from '@/types/events';
import type { ExportPeopleResponse, ExportPerson } from '@/types/registration';
import TargetPicker, { FEST, FEST_NAME } from '@/components/registration/TargetPicker';
import Dialog from '@/components/ui/Dialog';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, primary, rows, td, th, thead } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

type Stay = 'all' | 'with' | 'without';

/** Special events first. */
const loadEvents = async (): Promise<Event[]> => {
  const answers = await Promise.allSettled([fetchSpecialEvents(), fetchEvents()]);
  if (answers.every((item) => item.status === 'rejected')) throw new Error('The events could not be loaded.');
  const all: Event[] = answers.flatMap((item) => (item.status === 'fulfilled' ? item.value?.events || [] : []));
  return [...new Map(all.map((item) => [item.id, item])).values()];
};

const split = (value: string) => value.split(',').filter(Boolean);
const flip = (list: string[], item: string) => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);
/** Noon in India, so that no time zone shows the day before. */
const dateName = (date: string) => day(`${date}T12:00:00+05:30`);

function Chip({ on, onClick, disabled, children, note }: { on: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={`inline-flex min-h-9 max-w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${on ? 'border-accent bg-accent text-white' : 'border-line-strong bg-surface text-ink hover:bg-surface-2'}`}>
      {on && <FiCheck size={14} aria-hidden className="shrink-0" />}
      <span className="min-w-0 break-words">{children}</span>
      {note && <span className={`shrink-0 text-xs font-normal ${on ? 'text-white' : 'text-ink-3'}`}>{note}</span>}
    </button>
  );
}

/** The rest is behind "and … more". */
const TARGETS_SHOWN = 12;
const textButton = 'text-sm font-medium text-accent-ink hover:underline disabled:cursor-not-allowed disabled:opacity-50 disabled:no-underline';

export default function RegistrationExportPage() {
  const events = useCaResource<Event[] | null>('export-events', loadEvents, null);
  const [savedEvents, setEvents] = useUrlState('events', '');
  const [savedFest, setFest] = useUrlState('fest', '');
  const [savedDays, setDays] = useUrlState('days', '');
  const [savedStay, setStay] = useUrlState('stay', 'all');
  const [choosing, setChoosing] = useState(false);
  const [size, setSize] = useRows();
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [photo, setPhoto] = useState<{ person: ExportPerson; url: string } | null>(null);
  const stay: Stay = savedStay === 'with' || savedStay === 'without' ? savedStay : 'all';
  const fest = savedFest === 'yes';
  const busy = Boolean(progress);

  // An event that was deleted since the address was saved is left out
  const chosen = useMemo(() => split(savedEvents).filter((id) => events.data?.some((item) => item.id === id)), [savedEvents, events.data]);

  const wanted = JSON.stringify({ ids: [...chosen].sort(), fest });
  // Several clicks in a row ask the server once
  const settled = useDebounced(wanted, 500);
  const people = useCaResource<ExportPeopleResponse | null>(`export-${settled}`, async () => {
    const ask = JSON.parse(settled) as { ids: string[]; fest: boolean };
    return ask.ids.length || ask.fest ? fetchExportPeople(ask.ids, ask.fest) : null;
  }, null);
  const nothingChosen = chosen.length === 0 && !fest;
  const loading = events.loading || people.loading || settled !== wanted;
  const answer = nothingChosen || people.error ? null : people.data;

  const dates = useMemo(() => [...new Set((answer?.sources || []).flatMap((item) => item.dates))].sort(), [answer]);
  const days = split(savedDays).filter((date) => dates.includes(date)).sort();
  const dayKey = days.join();
  const undated = (answer?.sources || []).filter((item) => item.dates.length === 0);
  const sourceName = useMemo(() => new Map((answer?.sources || []).map((item) => [item.id, item.name])), [answer]);

  const list = useMemo(() => {
    const picked = split(dayKey);
    const open = new Set((answer?.sources || []).filter((item) => picked.length === 0 || item.dates.some((date) => picked.includes(date))).map((item) => item.id));
    return (answer?.data || [])
      .map((item) => ({ ...item, from: item.from.filter((id) => open.has(id)) }))
      .filter((item) => item.from.length > 0 && (stay === 'all' || item.accomadation_selected === (stay === 'with')))
      .sort((a, b) => (a.full_name || '~').localeCompare(b.full_name || '~', undefined, { sensitivity: 'base', numeric: true }));
  }, [answer, dayKey, stay]);
  const paged = usePaged(list, size, { key: `${wanted}|${dayKey}|${stay}` });

  const festDay = (date: string) => answer?.fest_days.find((item) => item.date === date)?.label;

  const save = async (type: 'docx' | 'pdf') => {
    setProgress({ current: 0, total: list.length, message: 'Starting' });
    try {
      const names = [...sourceName.values()];
      const make = type === 'docx' ? generateDossierDocx : generateDossierPdf;
      const blob = await make({
        eventName: names.join(', '),
        filterLabel: [days.length ? days.map(dateName).join(', ') : 'All days', { all: 'With and without a stay', with: 'With a stay', without: 'Without a stay' }[stay]].join(' - '),
        participants: list,
        onProgress: setProgress,
      });
      const file = names.length === 1 ? names[0].replace(/[^a-z0-9]+/gi, '-') : `${names.length}-events`;
      const part = { all: 'everyone', with: 'with-stay', without: 'without-stay' }[stay];
      downloadFileBlob(blob, `${[file, ...(days.length > 3 ? [`${days.length}-days`] : days), part].join('-')}.${type}`);
    } catch (err) {
      toast.error(errorText(err, 'The file could not be made.'));
    } finally {
      setProgress(null);
    }
  };
  const showId = async (person: ExportPerson) => {
    try {
      const url = (await fetchIdLinks([person.user_id]))[person.user_id];
      if (!url) throw new Error('This ID is not available.');
      setPhoto({ person, url });
    } catch (err) {
      toast.error(errorText(err, 'The ID could not be opened.'));
    }
  };
  const blocked = busy || loading || list.length === 0;
  const percent = progress?.total ? Math.round((progress.current / progress.total) * 100) : 0;
  const targets = [...(fest ? [FEST] : []), ...chosen];
  const setTargets = (ids: string[]) => { setFest(ids.includes(FEST) ? 'yes' : ''); setEvents(ids.filter((id) => id !== FEST).join()); };
  const targetName = (id: string) => (id === FEST ? FEST_NAME : events.data?.find((item) => item.id === id)?.name || id);

  return (
    <div className="space-y-5">
      <PageHeader
        title="ID card files"
        description="Participants of the events you choose with their college ID, for printing. A person in several events is listed once."
        onRefresh={people.reload}
        refreshing={loading}
        actions={<><IconButton icon={FiFileText} label="Word" disabled={blocked} onClick={() => void save('docx')} showLabel /><IconButton icon={FiFileText} label="PDF" tone="primary" disabled={blocked} onClick={() => void save('pdf')} showLabel /></>}
      />
      <Section
        title="Target events and fest"
        action={<button type="button" className={primary} disabled={busy || !events.data} onClick={() => setChoosing(true)}><FiList size={16} aria-hidden />{nothingChosen ? 'Choose' : 'Change'}</button>}
      >
        <div className="space-y-4">
          {events.error && <ErrorState message={events.error} onRetry={events.reload} compact />}
          {nothingChosen ? !events.error && <p className="text-sm text-ink-3">{events.data ? 'Nothing chosen yet.' : 'Loading events'}</p> : (
            <ul aria-label="Chosen" className="flex flex-wrap gap-2">
              {targets.slice(0, TARGETS_SHOWN).map((id) => (
                <li key={id} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-accent-soft pl-3 text-sm font-medium text-accent-ink">
                  <span className="min-w-0 break-words py-1.5">{targetName(id)}</span>
                  <button type="button" disabled={busy} aria-label={`Remove ${targetName(id)}`} onClick={() => setTargets(targets.filter((other) => other !== id))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-surface-2 disabled:opacity-50"><FiX size={14} aria-hidden /></button>
                </li>
              ))}
              {targets.length > TARGETS_SHOWN && <li><button type="button" className={`${textButton} h-9 px-2`} disabled={busy} onClick={() => setChoosing(true)}>and {count(targets.length - TARGETS_SHOWN)} more</button></li>}
            </ul>
          )}
          {dates.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="mb-2 text-sm font-medium">Days</p>
              <div role="group" aria-label="Days" className="flex flex-wrap gap-2">
                <Chip on={days.length === 0} disabled={busy} onClick={() => setDays('')}>All days</Chip>
                {dates.map((date) => <Chip key={date} on={days.includes(date)} disabled={busy} onClick={() => setDays(flip(days, date).join())} note={festDay(date)}>{dateName(date)}</Chip>)}
              </div>
              {days.length > 0 && undated.length > 0 && <p className="mt-2 text-xs text-ink-3">Left out, because no date is set: {undated.map((item) => item.name).join(', ')}.</p>}
            </div>
          )}
        </div>
      </Section>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select aria-label="Stay" value={stay} disabled={busy} onChange={(event) => setStay(event.target.value)}><option value="all">With and without a stay</option><option value="with">With a stay</option><option value="without">Without a stay</option></Select>
        <RowsSelect value={size} onChange={setSize} />
      </div>
      {progress && (
        <div role="status" className={`${card} p-4`}>
          <p className="flex justify-between gap-3 text-sm"><span>{progress.message}</span><span className="tabular-nums text-ink-2">{percent}%</span></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${percent}%` }} /></div>
        </div>
      )}
      <Stats loading={loading && !nothingChosen} items={[{ label: 'Participants', value: count(list.length) }, { label: 'With a stay', value: count(list.filter((item) => item.accomadation_selected).length) }, { label: 'With an ID picture', value: count(list.filter((item) => item.has_college_id).length) }]} />
      <div className={`${card} overflow-hidden`}>
        {events.error && !fest ? <EmptyState title="Choose your targets above" /> : events.loading ? <TableSkeleton /> : nothingChosen ? <EmptyState title="Choose events or the fest above" /> : loading ? <TableSkeleton /> : people.error ? <ErrorState message={people.error} onRetry={people.reload} compact /> : list.length === 0 ? <EmptyState title="Nobody matches these choices" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Participant</th><th className={th}>Registered for</th><th className={th}>Phone</th><th className={th}>College</th><th className={th}>Aadhaar</th><th className={th}>Stay</th><th className={th}>College ID</th></tr></thead>
              <tbody className={rows}>
                {paged.shown.map((item) => {
                  const names = item.from.map((id) => sourceName.get(id) || id);
                  return (
                    <tr key={item.user_id} className="hover:bg-surface-2/60">
                      <td className={td}><span className="font-semibold">{item.full_name}</span><span className="block text-xs text-ink-3">{item.email_id}</span></td>
                      <td className={td}>{names.slice(0, 3).join(', ')}{names.length > 3 && <span className="text-ink-3" title={names.slice(3).join(', ')}> and {plural(names.length - 3, 'other')}</span>}</td>
                      <td className={td}>{item.phone_number}</td>
                      <td className={td}>{item.college_name}</td>
                      <td className={`${td} whitespace-nowrap font-mono text-xs`}>{item.aadhar_id_number || 'Not given'}</td>
                      <td className={td}>{item.accomadation_selected ? 'Yes' : 'No'}</td>
                      <td className={td}>{item.has_college_id ? <IconButton icon={FiImage} label="Show the ID" tone="plain" onClick={() => void showId(item)} /> : <span className="text-ink-3">Not uploaded</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager {...paged.pager} />
      {choosing && <TargetPicker events={events.data || []} chosen={targets} onClose={() => setChoosing(false)} onApply={(ids) => { setTargets(ids); setChoosing(false); }} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <Dialog title={photo.person.full_name} description="College ID" onClose={() => setPhoto(null)} wide><img src={photo.url} alt={`College ID of ${photo.person.full_name}`} className="mx-auto max-h-[70dvh] rounded-lg" /></Dialog>}
    </div>
  );
}
