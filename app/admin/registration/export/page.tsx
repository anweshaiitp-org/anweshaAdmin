'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiFileText, FiImage } from 'react-icons/fi';
import { usePaged, useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useCaResource } from '@/hooks/useCaResource';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { fetchEventRegistrationsExport } from '@/lib/registrationService';
import { downloadFileBlob, generateDossierDocx, generateDossierPdf, type ExportProgress } from '@/lib/dossierExport';
import { count, errorText } from '@/lib/format';
import { maskAadhaar } from '@/lib/mask';
import type { Event } from '@/types/events';
import type { ExportParticipantItem } from '@/types/registration';
import Dialog from '@/components/ui/Dialog';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import Stats from '@/components/ui/Stat';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, control, rows, td, th, thead } from '@/components/ui/styles';

type Stay = 'all' | 'with' | 'without';

/** Only events that one person enters alone, special ones first. */
const loadEvents = async (): Promise<Event[]> => {
  const answers = await Promise.allSettled([fetchSpecialEvents(), fetchEvents()]);
  if (answers.every((item) => item.status === 'rejected')) throw new Error('The events could not be loaded.');
  const all: Event[] = answers.flatMap((item) => (item.status === 'fulfilled' ? item.value?.events || [] : []));
  return [...new Map(all.filter((item) => !item.max_team_size || item.max_team_size <= 1).map((item) => [item.id, item])).values()];
};

export default function RegistrationExportPage() {
  const events = useCaResource<Event[] | null>('export-events', loadEvents, null);
  const [chosen, setChosen] = useUrlState('event', '');
  const [savedStay, setStay] = useUrlState('stay', 'all');
  const [size, setSize] = useRows();
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [photo, setPhoto] = useState<ExportParticipantItem | null>(null);
  const stay: Stay = savedStay === 'with' || savedStay === 'without' ? savedStay : 'all';
  const eventId = chosen || events.data?.[0]?.id || '';
  const eventName = events.data?.find((item) => item.id === eventId)?.name || 'Event';

  const people = useCaResource<ExportParticipantItem[] | null>(`export-${eventId}-${stay}`, async () => {
    if (!eventId) return null;
    const res = await fetchEventRegistrationsExport(eventId, stay);
    if (!res.success) throw new Error('The registrations could not be loaded.');
    // Hidden here, before anything else sees it, so no table and no file can hold the full number
    return (res.data || []).map((item) => ({ ...item, aadhar_id_number: maskAadhaar(item.aadhar_id_number) }));
  }, null);
  const list = useMemo(() => [...(people.data || [])].sort((a, b) => (a.full_name || '~').localeCompare(b.full_name || '~', undefined, { sensitivity: 'base', numeric: true })), [people.data]);
  const paged = usePaged(list, size, { key: `${chosen}|${stay}` });

  const save = async (type: 'docx' | 'pdf') => {
    setProgress({ current: 0, total: list.length, message: 'Starting' });
    try {
      const make = type === 'docx' ? generateDossierDocx : generateDossierPdf;
      const blob = await make({ eventName, accommodationFilter: stay, participants: list, onProgress: setProgress });
      const part = { all: 'everyone', with: 'with-stay', without: 'without-stay' }[stay];
      downloadFileBlob(blob, `${eventName.replace(/[^a-z0-9]+/gi, '-')}-${part}-${new Date().toISOString().slice(0, 10)}.${type}`);
    } catch (err) {
      toast.error(errorText(err, 'The file could not be made.'));
    } finally {
      setProgress(null);
    }
  };
  const blocked = Boolean(progress) || people.loading || list.length === 0;
  const percent = progress?.total ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="ID card files"
        description="Participants of one event with their college ID, for printing."
        onRefresh={people.reload}
        refreshing={people.loading}
        actions={<><IconButton icon={FiFileText} label="Word" disabled={blocked} onClick={() => void save('docx')} showLabel /><IconButton icon={FiFileText} label="PDF" tone="primary" disabled={blocked} onClick={() => void save('pdf')} showLabel /></>}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <select aria-label="Event" value={eventId} disabled={!events.data || Boolean(progress)} onChange={(event) => setChosen(event.target.value)} className={`${control} min-w-0 sm:w-80`}>
          {!events.data?.length && <option value="">{events.error || (events.data ? 'No events' : 'Loading events')}</option>}
          {events.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select aria-label="Stay" value={stay} disabled={Boolean(progress)} onChange={(event) => setStay(event.target.value)} className={control}><option value="all">With and without a stay</option><option value="with">With a stay</option><option value="without">Without a stay</option></select>
        <RowsSelect value={size} onChange={setSize} />
      </div>
      {progress && (
        <div role="status" className={`${card} p-4`}>
          <p className="flex justify-between gap-3 text-sm"><span>{progress.message}</span><span className="tabular-nums text-ink-2">{percent}%</span></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${percent}%` }} /></div>
        </div>
      )}
      <Stats loading={people.loading} items={[{ label: 'Participants', value: count(list.length) }, { label: 'With a stay', value: count(list.filter((item) => item.accomadation_selected).length) }, { label: 'With an ID picture', value: count(list.filter((item) => item.college_id_url || item.college_id_card).length) }]} />
      <div className={`${card} overflow-hidden`}>
        {people.error || events.error ? <ErrorState message={people.error || events.error} onRetry={() => { events.reload(); people.reload(); }} compact /> : people.loading ? <TableSkeleton /> : list.length === 0 ? <EmptyState title="Nobody has a confirmed registration here" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Participant</th><th className={th}>Phone</th><th className={th}>College</th><th className={th}>Aadhaar</th><th className={th}>Stay</th><th className={th}>College ID</th></tr></thead>
              <tbody className={rows}>
                {paged.shown.map((item) => (
                  <tr key={item.registration_id || item.user_id} className="hover:bg-surface-2/60">
                    <td className={td}><span className="font-semibold">{item.full_name}</span><span className="block text-xs text-ink-3">{item.email_id}</span></td>
                    <td className={td}>{item.contact || item.phone_number}</td>
                    <td className={td}>{item.college_name}</td>
                    <td className={`${td} whitespace-nowrap font-mono text-xs`}>{item.aadhar_id_number || 'Not given'}</td>
                    <td className={td}>{item.accomadation_selected ? 'Yes' : 'No'}</td>
                    <td className={td}>{item.college_id_url ? <IconButton icon={FiImage} label="Show the ID" tone="plain" onClick={() => setPhoto(item)} /> : <span className="text-ink-3">{item.college_id_card ? 'Not available' : 'Not uploaded'}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager {...paged.pager} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo?.college_id_url && <Dialog title={photo.full_name} description="College ID" onClose={() => setPhoto(null)} wide><img src={photo.college_id_url} alt={`College ID of ${photo.full_name}`} className="mx-auto max-h-[70dvh] rounded-lg" /></Dialog>}
    </div>
  );
}
