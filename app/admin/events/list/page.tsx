'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FiCornerDownRight, FiEdit2, FiPlus, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePaged, useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { exportAllEvents } from '@/lib/exportUtils';
import { groupEventsByParent } from '@/lib/eventHierarchy';
import { dayTime, errorText, plural, rupees } from '@/lib/format';
import { EventTag, SpecialEventType, type Event } from '@/types/events';
import ExportDropdown from '@/components/common/ExportDropdown';
import Badge, { words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, control, rows, td, th, thead } from '@/components/ui/styles';

export default function EventListPage() {
  const { can } = useAccess();
  const [search, setSearch] = useUrlState('search', '');
  const [kind, setKind] = useUrlState('kind', '');
  const [tag, setTag] = useUrlState('tag', '');
  const [status, setStatus] = useUrlState('status', '');
  const [size, setSize] = useRows();
  const [events, setEvents] = useState<Event[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const results = await Promise.allSettled([fetchEvents(), fetchSpecialEvents()]);
    const failed = results.find((result) => result.status === 'rejected');
    const loaded = results.flatMap((result) => (result.status === 'fulfilled' ? result.value.events || [] : []));
    if (failed && loaded.length === 0) setError(errorText(failed.reason, 'The events could not be loaded.'));
    else {
      if (failed) toast.error(`Some events are missing: ${errorText(failed.reason, 'they could not be loaded.')}`);
      setEvents([...new Map(loaded.map((event) => [event.id, event])).values()]);
    }
    setLoading(false);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const { ordered, info } = useMemo(() => {
    const text = search.trim().toLowerCase();
    const shown = (events || []).filter((event) =>
      (!text || [event.name, event.id, event.venue, String(event.organizer || '')].some((value) => value?.toLowerCase().includes(text))) &&
      (!kind || (kind === 'REGULAR' ? !event.is_special : kind === 'SPECIAL' ? event.is_special : event.special_event_type === kind)) &&
      (!tag || event.tags?.includes(tag as EventTag)) &&
      (!status || event.is_active === (status === 'active')));
    return groupEventsByParent(shown, events || []);
  }, [events, search, kind, tag, status]);

  const list = usePaged(ordered, size, { key: `${search}|${kind}|${tag}|${status}` });
  const filtered = Boolean(search || kind || tag || status);

  return (
    <div className="space-y-5">
      <PageHeader
        title="All events"
        onRefresh={() => void load()}
        refreshing={loading}
        actions={
          <>
            <ExportDropdown label="Export all events" onExport={exportAllEvents} />
            {can('events:create') && <IconButton icon={FiPlus} label="New event" tone="primary" href="/admin/events/add" showLabel />}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <SearchField value={search} onChange={setSearch} placeholder="Search name, venue or organiser" className="col-span-2 sm:max-w-xs sm:flex-1" />
        <select aria-label="Kind" value={kind} onChange={(event) => setKind(event.target.value)} className={`${control} col-span-2 min-w-0`}>
          <option value="">Every kind</option>
          <option value="REGULAR">Normal events</option>
          <option value="SPECIAL">All special events</option>
          {Object.values(SpecialEventType).map((value) => <option key={value} value={value}>Special: {words(value)}</option>)}
        </select>
        <select aria-label="Category" value={tag} onChange={(event) => setTag(event.target.value)} className={`${control} min-w-0`}>
          <option value="">All categories</option>
          {tag && !Object.values(EventTag).includes(tag as EventTag) && <option value={tag}>{words(tag)}</option>}
          {Object.values(EventTag).map((value) => <option key={value} value={value}>{words(value)}</option>)}
        </select>
        <select aria-label="Visibility" value={status} onChange={(event) => setStatus(event.target.value)} className={`${control} min-w-0`}>
          <option value="">Visible and hidden</option>
          <option value="active">Visible</option>
          <option value="inactive">Hidden</option>
        </select>
        <RowsSelect value={size} onChange={setSize} className="col-span-2" />
        {filtered && (
          <button type="button" onClick={() => { setSearch(''); setKind(''); setTag(''); setStatus(''); }} className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 px-2 text-sm font-medium text-accent-ink hover:underline">
            <FiX size={15} /> Clear filters
          </button>
        )}
      </div>

      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={() => void load()} compact />
          : !events ? <TableSkeleton rows={10} />
          : ordered.length === 0 ? <EmptyState title={filtered ? 'No events match' : 'No events yet'} />
          : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={thead}><tr><th className={th}>Event</th><th className={th}>Event time</th><th className={th}>Registration deadline</th><th className={th}>Venue</th><th className={th}>Fee</th><th className={th}>Status</th>{can('events:update') && <th className={th}><span className="sr-only">Actions</span></th>}</tr></thead>
                <tbody className={rows}>
                  {list.shown.map((event) => {
                    const place = info[event.id];
                    const href = `/admin/events/${encodeURIComponent(event.id)}`;
                    return (
                      <tr key={event.id} className="hover:bg-surface-2/60">
                        <td className={td}>
                          <div className="flex items-start gap-2">
                            {place?.depth === 1 && <FiCornerDownRight size={15} className="mt-0.5 shrink-0 text-ink-3" aria-label="Sub-event" />}
                            <div>
                              <Link href={href} className="font-semibold hover:underline">{event.name}</Link>
                              <span className="mt-1 flex flex-wrap gap-1">
                                {event.is_special && <Badge tone="brand">{words(event.special_event_type) || 'Special'}</Badge>}
                                {event.is_parent && <Badge>{place?.childCount ? plural(place.childCount, 'sub-event') : 'Parent'}</Badge>}
                                {event.parent_event_id && place?.depth === 0 && <Badge>Part of {place.parentName}</Badge>}
                                {event.tags?.map((value) => <Badge key={value}>{words(value)}</Badge>)}
                                {event.fest_day && <Badge>Day {event.fest_day}</Badge>}
                                {event.edition && <Badge>{words(event.edition)}</Badge>}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className={`${td} whitespace-nowrap`}>{dayTime(event.start_time, 'Not set')}{event.end_time && <span className="block text-xs text-ink-3">to {dayTime(event.end_time)}</span>}</td>
                        <td className={`${td} whitespace-nowrap`}>{dayTime(event.registration_deadline, 'None')}</td>
                        <td className={td}>{event.is_online ? 'Online' : event.venue || '—'}</td>
                        <td className={`${td} tabular-nums`}>{event.registration_fee ? rupees(event.registration_fee) : 'Free'}</td>
                        <td className={td}><Badge tone={event.is_active ? 'good' : 'neutral'}>{event.is_active ? 'Visible' : 'Hidden'}</Badge></td>
                        {can('events:update') && <td className={td}><span className="flex justify-end"><IconButton icon={FiEdit2} label="Edit" tone="plain" href={`${href}/edit`} /></span></td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>
      {events && ordered.length > 0 && <Pager {...list.pager} summary={plural(ordered.length, 'event')} />}
    </div>
  );
}
