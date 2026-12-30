'use client';

import React, { useState } from 'react';
import { day } from '@/lib/format';
import { SpecialEventType, type Event } from '@/types/events';
import Dialog from '@/components/ui/Dialog';
import SearchField from '@/components/ui/SearchField';
import { primary, secondary } from '@/components/ui/styles';

/** The id of the fest registrations among the targets, as the backend names it. */
export const FEST = 'FEST';
export const FEST_NAME = 'Fest registrations';

interface Row { id: string; name: string; note: string }

const isFest = (event: Event) => event.special_event_type === SpecialEventType.FEST || event.special_event_type === SpecialEventType.FEST_PASS;
const rowOf = (event: Event): Row => ({ id: event.id, name: event.name, note: event.start_time ? day(event.start_time) : 'No date' });

/** Chooses events and the fest. Nothing changes on the page until "Apply". */
export default function TargetPicker({ events, chosen, onApply, onClose }: { events: Event[]; chosen: string[]; onApply: (ids: string[]) => void; onClose: () => void }) {
  const [picked, setPicked] = useState(() => new Set(chosen));
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const groups = [
    { title: 'Fest and passes', rows: [{ id: FEST, name: FEST_NAME, note: 'Everyone with a fest pass or accommodation' }, ...events.filter(isFest).map(rowOf)] },
    { title: 'Special events', rows: events.filter((event) => event.is_special && !isFest(event)).map(rowOf) },
    { title: 'Events', rows: events.filter((event) => !event.is_special && !isFest(event)).map(rowOf) },
  ].map((group) => ({ ...group, rows: group.rows.filter((row) => `${row.name} ${group.title}`.toLowerCase().includes(term)) })).filter((group) => group.rows.length > 0);
  const shown = groups.flatMap((group) => group.rows.map((row) => row.id));
  const change = (ids: string[], on: boolean) => setPicked((before) => {
    const next = new Set(before);
    for (const id of ids) if (on) next.add(id); else next.delete(id);
    return next;
  });

  return (
    <Dialog
      title="Target events and fest"
      description="People in at least one of them are listed, each person once."
      onClose={onClose}
      footer={<><button type="button" className={secondary} onClick={onClose}>Cancel</button><button type="button" className={primary} onClick={() => onApply([...picked])}>Apply, {picked.size} selected</button></>}
    >
      <div className="sticky -top-4 z-10 -mx-5 -mt-4 space-y-3 border-b border-line bg-surface px-5 py-4">
        <SearchField value={search} onChange={setSearch} placeholder="Search events, fest and passes" />
        <div className="flex gap-2">
          <button type="button" className={secondary} disabled={shown.every((id) => picked.has(id))} onClick={() => change(shown, true)}>{term ? 'Select these' : 'Select all'}</button>
          <button type="button" className={secondary} disabled={!shown.some((id) => picked.has(id))} onClick={() => change(shown, false)}>{term ? 'Deselect these' : 'Deselect all'}</button>
        </div>
      </div>
      {groups.length === 0 && <p className="py-8 text-center text-sm text-ink-3">Nothing has this name</p>}
      {groups.map((group) => (
        <fieldset key={group.title} className="mt-4">
          <legend className="mb-1 text-xs font-medium text-ink-3">{group.title}</legend>
          {group.rows.map((row) => (
            <label key={row.id} className="-mx-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-surface-2">
              <input type="checkbox" checked={picked.has(row.id)} onChange={(event) => change([row.id], event.target.checked)} className="h-4 w-4 shrink-0 accent-[var(--accent)]" />
              <span className="min-w-0 flex-1 break-words font-medium">{row.name}</span>
              <span className="max-w-[45%] text-right text-xs text-ink-3">{row.note}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </Dialog>
  );
}
