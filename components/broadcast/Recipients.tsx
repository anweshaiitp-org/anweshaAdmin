'use client';

import React, { useCallback, useState } from 'react';
import { FiX } from 'react-icons/fi';
import type { BroadcastDraft } from '@/types/broadcast';
import type { Event } from '@/types/events';
import type { User } from '@/types/users';
import { useDebounced } from '@/hooks/useDebounced';
import { useFestResource } from '@/hooks/useFestResource';
import { useRoles } from '@/hooks/useRoles';
import { AUDIENCES } from '@/lib/broadcastService';
import { fetchAllEvents } from '@/lib/eventService';
import { day } from '@/lib/format';
import { STAFF_ROLES } from '@/lib/roleNames';
import { searchAdminUsers } from '@/lib/userService';
import Field from '@/components/ui/Field';
import SearchField from '@/components/ui/SearchField';
import { label } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

type Change = (change: Partial<BroadcastDraft>) => void;

function PeoplePicker({ people, onChange }: { people: BroadcastDraft['people']; onChange: Change }) {
  const [query, setQuery] = useState('');
  const text = useDebounced(query, 400).trim();
  const find = useCallback(async () => (await searchAdminUsers({ q: text, limit: 10 })).users, [text]);
  const found = useFestResource<User[]>(find, text.length >= 2, 'The search did not work.');
  const picked = new Set(people.map((person) => person.anwesha_id));
  const list = (found.data || []).filter((user) => user.anwesha_id && !picked.has(user.anwesha_id));

  return (
    <div className="space-y-3">
      <span className={`${label} needed`}>People</span>
      <SearchField value={query} onChange={setQuery} placeholder="Name, email, phone or Anwesha ID" className="w-full" />
      {text.length >= 2 && query.trim().length >= 2 && (
        <ul className="max-h-60 divide-y divide-line overflow-y-auto rounded-lg border border-line">
          {list.map((user) => (
            <li key={user.anwesha_id}>
              <button type="button" onClick={() => { onChange({ people: [...people, { anwesha_id: user.anwesha_id || '', full_name: user.full_name }] }); setQuery(''); }} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-surface-2">
                <span className="min-w-0 truncate font-medium">{user.full_name}</span>
                <span className="min-w-0 truncate text-xs text-ink-3">{user.email_id}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-3 py-3 text-sm text-ink-3">{found.loading ? 'Searching' : found.error || 'No one was found.'}</li>}
        </ul>
      )}
      {people.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {people.map((person) => (
            <li key={person.anwesha_id} className="inline-flex items-center gap-1 rounded-md bg-surface-2 py-1 pl-2 pr-1 text-sm">
              {person.full_name}
              <button type="button" aria-label={`Remove ${person.full_name}`} data-tip="Remove" onClick={() => onChange({ people: people.filter((item) => item !== person) })} className="rounded p-1 text-ink-3 hover:text-ink"><FiX size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Who gets the email. */
export default function Recipients({ draft, onChange }: { draft: BroadcastDraft; onChange: Change }) {
  const roles = useRoles();
  const events = useFestResource<Event[]>(fetchAllEvents, draft.audience === 'EVENT_SPECIFIC', 'The events could not be loaded.');
  const options = [{ value: 'USER', label: 'Participant' }, ...STAFF_ROLES, ...roles.filter((role) => !STAFF_ROLES.some((item) => item.value === role.value))];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field title="To">
          <Select value={draft.audience} onChange={(event) => onChange({ audience: event.target.value })} className="w-full">
            {Object.entries(AUDIENCES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </Select>
        </Field>
        {draft.audience === 'EVENT_SPECIFIC' && (
          <Field title="Event" needed error={events.error || undefined}>
            <Select value={draft.eventId} disabled={!events.data} onChange={(event) => onChange({ eventId: event.target.value })} className="w-full">
              <option value="">{events.loading ? 'Loading' : 'Choose an event'}</option>
              {(events.data || []).map((item) => <option key={item.id} value={item.id}>{item.name}{item.start_time ? `, ${day(item.start_time)}` : ''}</option>)}
            </Select>
          </Field>
        )}
        {draft.audience === 'ROLE_BASED' && (
          <Field title="Role" needed>
            <Select value={draft.role} onChange={(event) => onChange({ role: event.target.value })} className="w-full">
              <option value="">Choose a role</option>
              {options.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </Select>
          </Field>
        )}
      </div>
      {draft.audience === 'SPECIFIC' && <PeoplePicker people={draft.people} onChange={onChange} />}
    </div>
  );
}
