'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FiEdit2, FiTrash2, FiX } from 'react-icons/fi';
import { toast } from 'sonner';
import { useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { adminDeleteRegistration, fetchAllRegistrations, fetchEventRegistrationsPaginated, registrationPage } from '@/lib/registrationService';
import { exportAllRegistrations, exportEventRegistrations } from '@/lib/exportUtils';
import { day, dayTime, errorText, plural } from '@/lib/format';
import type { Event } from '@/types/events';
import type { SoloParticipant, TeamRegistration } from '@/types/registration';
import EditRegistrationModal, { type EditableRegistration } from '@/components/registration/EditRegistrationModal';
import { IdCardFilter, PaymentFilter } from '@/components/registration/Filters';
import ExportDropdown from '@/components/common/ExportDropdown';
import Badge, { IdCardStatus, Status, words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { useConfirm } from '@/components/ui/useConfirm';
import PersonLink from '@/components/users/PersonLink';
import { card, rows, td, th, thead } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

type Row = EditableRegistration & Partial<SoloParticipant> & Partial<Omit<TeamRegistration, 'members'>> & {
  registration_type: 'solo' | 'team';
  is_special?: boolean;
  special_event_type?: string;
};
interface List { rows: Row[]; total: number; pages: number; type?: 'solo' | 'team'; eventName?: string }

export default function RegistrationsPage() {
  const { can } = useAccess();
  const [eventId, setEventId] = useUrlState('eventId', '');
  const [payment, setPayment] = useUrlState('payment_status', 'ALL');
  const [idCard, setIdCard] = useUrlState('id_card_status', 'ALL');
  const [page, setPage] = useUrlState('page', 1);
  const [size, setSize] = useRows();

  const [events, setEvents] = useState<Event[]>([]);
  const [list, setList] = useState<List | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloads, setReloads] = useState(0);
  const [editing, setEditing] = useState<Row | null>(null);
  const [confirm, confirmDialog] = useConfirm();
  const latest = useRef(0);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([fetchSpecialEvents(), fetchEvents()]).then((results) => {
      if (!active) return;
      const all = results.flatMap((result) => (result.status === 'fulfilled' ? result.value.events || [] : []));
      setEvents([...new Map(all.map((event) => [event.id, event])).values()]);
      if (results.some((result) => result.status === 'rejected')) toast.error('Some events could not be loaded, so the event list may be incomplete.');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const id = ++latest.current;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const next: List = await (async () => {
          if (!eventId) {
            const res = await registrationPage((at, limit) => fetchAllRegistrations(at, limit, payment, idCard), page, size);
            return { rows: res.data as Row[], total: res.total_registrations, pages: res.total_pages };
          }
          const res = await registrationPage((at, limit) => fetchEventRegistrationsPaginated(eventId, at, limit, payment, idCard), page, size);
          return {
            rows: (res.data as Row[]).map((row) => ({ ...row, registration_type: res.registration_type, event_id: eventId, event_name: res.event_name })),
            total: res.total_registrations, pages: res.total_pages, type: res.registration_type, eventName: res.event_name,
          };
        })();
        if (id === latest.current) setList(next);
      } catch (err) {
        if (id === latest.current) setError(errorText(err, 'The registrations could not be loaded.'));
      } finally {
        if (id === latest.current) setLoading(false);
      }
    };
    void load();
  }, [eventId, payment, idCard, page, size, reloads]);

  const reload = useCallback(() => setReloads((value) => value + 1), []);
  const filter = (set: (value: string) => void) => (value: string) => { set(value); setPage(1); };

  const remove = async (row: Row) => {
    const team = row.registration_type === 'team';
    const yes = await confirm({
      title: team ? 'Delete this team?' : 'Delete this registration?',
      body: <><span className="font-medium text-ink">{team ? row.team_name || row.team_id : row.full_name || row.anwesha_id}</span>{team && ' and all its members'} will be removed from {row.event_name || 'the event'}. This cannot be undone.</>,
      action: 'Delete',
    });
    if (!yes) return;
    try {
      await adminDeleteRegistration({ type: row.registration_type, event_id: row.event_id, user_id: row.user_id, anwesha_id: row.anwesha_id, team_id: row.team_id });
      toast.success(team ? 'Team deleted.' : 'Registration deleted.');
      reload();
    } catch (err) {
      toast.error(errorText(err, 'It could not be deleted.'));
    }
  };

  const canEdit = can('registrations:write');
  const canDelete = can('registrations:delete');
  const canOpenUser = can('users:details');
  const filtered = payment !== 'ALL' || idCard !== 'ALL';
  const special = events.filter((event) => event.is_special);
  const regular = events.filter((event) => !event.is_special);
  const option = (event: Event) => <option key={event.id} value={event.id}>{event.name}{event.is_active ? '' : ' (hidden)'}</option>;

  return (
    <div className="space-y-5">
      <PageHeader
        title={eventId ? list?.eventName || 'Registrations' : 'All registrations'}
        onRefresh={reload}
        refreshing={loading}
        actions={can('registrations:export') && (eventId
          ? list?.eventName && <ExportDropdown label={`Export ${list.eventName}`} onExport={(format, onProgress) => exportEventRegistrations(eventId, list.eventName || eventId, format, onProgress)} />
          : <ExportDropdown label="Export all registrations" onExport={exportAllRegistrations} />)}
      />

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Select aria-label="Event" value={eventId} onChange={(event) => filter(setEventId)(event.target.value)} className="col-span-2 min-w-0 sm:w-72">
          <option value="">All events</option>
          {eventId && !events.some((event) => event.id === eventId) && <option value={eventId}>{list?.eventName || 'Chosen event'}</option>}
          {special.length > 0 && <optgroup label="Special events and passes">{special.map(option)}</optgroup>}
          {regular.length > 0 && <optgroup label="Events">{regular.map(option)}</optgroup>}
        </Select>
        <PaymentFilter value={payment} onChange={filter(setPayment)} />
        <IdCardFilter value={idCard} onChange={filter(setIdCard)} />
        <RowsSelect value={size} onChange={(next) => { setSize(next); setPage(1); }} className="col-span-2" />
        {(filtered || eventId) && (
          <button type="button" onClick={() => { filter(setPayment)('ALL'); setIdCard('ALL'); setEventId(''); }} className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 px-2 text-sm font-medium text-accent-ink hover:underline">
            <FiX size={15} /> Clear filters
          </button>
        )}
      </div>
      {!eventId && idCard !== 'ALL' && <p className="text-sm text-ink-2">Only single registrations have an ID card of their own, so teams are left out here. Choose a team event to filter its members.</p>}

      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={reload} compact />
          : !list ? <TableSkeleton rows={10} />
          : list.rows.length === 0 ? <EmptyState title={filtered ? 'No registrations match' : 'No registrations yet'}>{filtered ? 'Try other filters.' : undefined}</EmptyState>
          : (
            <div className="overflow-x-auto" aria-busy={loading}>
              <table className={`w-full transition-opacity ${loading ? 'opacity-50' : ''}`}>
                <thead className={thead}>
                  <tr>
                    <th className={th}>Name</th>
                    {!eventId && <th className={th}>Event</th>}
                    {list.type === 'solo' && <><th className={th}>College</th><th className={th}>Contact</th></>}
                    {list.type === 'team' && <><th className={th}>Leader</th><th className={th}>Members</th></>}
                    <th className={th}>Registered</th>
                    {list.type !== 'team' && <th className={th}>ID card</th>}
                    <th className={th}>Payment</th>
                    {list.type === 'solo' && <th className={th}>Left the event</th>}
                    {(canEdit || canDelete) && <th className={th}><span className="sr-only">Actions</span></th>}
                  </tr>
                </thead>
                <tbody className={rows}>
                  {list.rows.map((row, index) => {
                    const team = row.registration_type === 'team';
                    const name = team ? row.team_name || row.team_id : row.full_name || row.anwesha_id;
                    const href = team
                      ? `/admin/registration/team/${encodeURIComponent(row.team_id || '')}`
                      : canOpenUser ? `/admin/users/${encodeURIComponent(row.user_id || row.anwesha_id || '')}` : '';
                    return (
                      <tr key={row.registration_id || row.team_id || index} className="hover:bg-surface-2/60">
                        <td className={td}>
                          {!team && href ? <PersonLink id={row.user_id || row.anwesha_id || ''}>{name}</PersonLink> : href ? <Link href={href} className="font-semibold hover:underline">{name}</Link> : <span className="font-semibold">{name}</span>}
                          <span className="block font-mono text-xs text-ink-3">{team ? row.team_id : row.anwesha_id}</span>
                        </td>
                        {!eventId && (
                          <td className={td}>
                            <span className="flex flex-wrap items-center justify-end gap-1.5 sm:justify-start">
                              <button type="button" onClick={() => filter(setEventId)(row.event_id || '')} data-tip="Show only this event" className="text-left hover:underline">{row.event_name}</button>
                              {row.is_special && <Badge tone="brand">{words(row.special_event_type) || 'Special'}</Badge>}
                              {team && <Badge>{row.member_count ? plural(row.member_count, 'member') : 'Team'}</Badge>}
                            </span>
                          </td>
                        )}
                        {list.type === 'solo' && <><td className={td}>{row.collage_name || '—'}</td><td className={td}><span className="block break-all">{row.email_id}</span><span className="block text-xs text-ink-3">{row.phone_number}</span></td></>}
                        {list.type === 'team' && <><td className={`${td} font-mono`}>{row.leader_anwesha_id || '—'}</td><td className={`${td} tabular-nums`}>{row.member_count}</td></>}
                        <td className={`${td} whitespace-nowrap`}>{day(row.date_of_registration)}</td>
                        {list.type !== 'team' && <td className={td}>{team ? '—' : <IdCardStatus value={row.id_card_status} />}</td>}
                        <td className={td}><Status value={row.payment_status} /></td>
                        {list.type === 'solo' && <td className={`${td} whitespace-nowrap`}>{dayTime(row.exited_at)}</td>}
                        {(canEdit || canDelete) && (
                          <td className={td}>
                            <span className="flex justify-end gap-1">
                              {canEdit && <IconButton icon={FiEdit2} label="Edit" tone="plain" onClick={() => setEditing(row)} />}
                              {canDelete && <IconButton icon={FiTrash2} label="Delete" tone="danger" onClick={() => void remove(row)} />}
                            </span>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>

      {list && !error && (
        <Pager page={page} pages={Math.max(1, list.pages)} hasNext={page < list.pages} busy={loading} onPage={(next) => { setPage(next); window.scrollTo({ top: 0 }); }} summary={plural(list.total, list.type === 'team' ? 'team' : 'registration')} />
      )}

      {editing && <EditRegistrationModal registration={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {confirmDialog}
    </div>
  );
}
