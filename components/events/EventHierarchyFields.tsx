'use client';

import React, { useEffect, useState } from 'react';
import { FiGitBranch } from 'react-icons/fi';
import type { Event } from '@/types/events';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { FEST_DAYS } from '@/lib/festConstants';

type HierarchyField = 'is_parent' | 'parent_event_id' | 'fest_day' | 'require_aadhar' | 'edition';

interface EventHierarchyFieldsProps {
  eventId?: string;
  subEventCount: number;
  isParent: boolean;
  parentEventId: string;
  festDay: string;
  requireAadhar: boolean;
  edition: string;
  errors: Record<string, string>;
  isDarkMode: boolean;
  inputCls: string;
  labelCls: string;
  onChange: (field: HierarchyField, value: string | boolean) => void;
}

const loadParents = async (excludeId?: string) => {
  const [regular, special] = await Promise.allSettled([fetchEvents(), fetchSpecialEvents()]);
  const all: Event[] = [
    ...(regular.status === 'fulfilled' ? regular.value.events || [] : []),
    ...(special.status === 'fulfilled' ? special.value.events || [] : [])
  ];
  const unique = Array.from(new Map(all.map((event) => [event.id, event])).values());
  return unique.filter((event) => event.is_parent && !event.parent_event_id && event.id !== excludeId).sort((a, b) => a.name.localeCompare(b.name));
};

export default function EventHierarchyFields({
  eventId,
  subEventCount,
  isParent,
  parentEventId,
  festDay,
  requireAadhar,
  edition,
  errors,
  isDarkMode,
  inputCls,
  labelCls,
  onChange
}: EventHierarchyFieldsProps) {
  const [parents, setParents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadParents(eventId)
      .then((list) => {
        if (active) setParents(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const muted = isDarkMode ? 'text-gray-400' : 'text-gray-500';
  const selectedMissing = parentEventId && !loading && !parents.some((event) => event.id === parentEventId);

  return (
    <div className={`p-5 rounded-2xl border mb-8 ${isDarkMode ? 'bg-gray-800/40 border-gray-700/60' : 'bg-gray-50/60 border-gray-200'}`}>
      <div className="flex items-center gap-2.5 mb-4">
        <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
          <FiGitBranch className="w-5 h-5" />
        </div>
        <div>
          <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Fest structure & entry</h3>
          <p className={`text-xs ${muted}`}>Group sub-events under a parent, pick the fest day and the Aadhaar rule.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isParent}
              onChange={(event) => {
                onChange('is_parent', event.target.checked);
                if (event.target.checked) onChange('parent_event_id', '');
              }}
              className="w-5 h-5 rounded border-2 border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className={`text-sm font-semibold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Parent event (has sub-events)</span>
          </label>
          <p className={`text-[11px] ${muted}`}>
            Parents group sub-events and are not registrable themselves.
            {subEventCount > 0 && ` This event has ${subEventCount} sub-event${subEventCount === 1 ? '' : 's'}.`}
          </p>
          {errors.is_parent && <p className="text-red-500 text-xs font-semibold">{errors.is_parent}</p>}
        </div>

        <div>
          <label className={labelCls}>Parent event</label>
          <select value={parentEventId} disabled={isParent} onChange={(event) => onChange('parent_event_id', event.target.value)} className={`${inputCls} disabled:opacity-50`}>
            <option value="">{loading ? 'Loading parent events…' : 'None (standalone event)'}</option>
            {selectedMissing && <option value={parentEventId}>{parentEventId}</option>}
            {parents.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
          {errors.parent_event_id ? (
            <p className="text-red-500 text-xs font-semibold mt-1">{errors.parent_event_id}</p>
          ) : (
            <p className={`text-[11px] mt-1 ${muted}`}>
              {isParent ? 'A parent cannot be a sub-event.' : 'Sub-events inherit the special-event flags of their parent.'}
            </p>
          )}
        </div>

        <div>
          <label className={labelCls}>Fest day</label>
          <select value={festDay} onChange={(event) => onChange('fest_day', event.target.value)} className={inputCls}>
            <option value="">Not on a fest day</option>
            {FEST_DAYS.map((day) => (
              <option key={day} value={String(day)}>
                Day {day}
              </option>
            ))}
          </select>
          <p className={`text-[11px] mt-1 ${muted}`}>Registered participants may enter on this day when event-day entry is enabled.</p>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-3 cursor-pointer md:mt-7">
            <input
              type="checkbox"
              checked={requireAadhar}
              onChange={(event) => onChange('require_aadhar', event.target.checked)}
              className="w-5 h-5 rounded border-2 border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className={`text-sm font-semibold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Require Aadhaar</span>
          </label>
          <p className={`text-[11px] ${muted}`}>Participants must upload Aadhaar before registering.</p>
        </div>

        <div>
          <label htmlFor="event-edition" className={labelCls}>Earlier edition</label>
          <input
            id="event-edition"
            value={edition}
            placeholder="e.g. GARBA_2026"
            maxLength={40}
            onChange={(event) => onChange('edition', event.target.value)}
            className={inputCls}
          />
          <p className={`text-[11px] mt-1 ${muted}`}>Leave empty for this fest. An event of an earlier edition stays saved but gives no ticket.</p>
        </div>
      </div>
    </div>
  );
}
