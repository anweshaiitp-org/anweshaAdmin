import React from 'react';
import { FiCornerDownRight, FiGitBranch } from 'react-icons/fi';
import type { Event } from '@/types/events';
import type { EventHierarchyInfo } from '@/lib/eventHierarchy';

interface EventHierarchyBadgesProps {
  event: Event;
  info?: EventHierarchyInfo;
  isDarkMode: boolean;
}

const chip = 'inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider border';

export default function EventHierarchyBadges({ event, info, isDarkMode }: EventHierarchyBadgesProps) {
  const blue = isDarkMode ? 'bg-blue-900/40 text-blue-300 border-blue-800/60' : 'bg-blue-50 text-blue-700 border-blue-200';
  const gray = isDarkMode ? 'bg-gray-700 text-gray-300 border-gray-600' : 'bg-gray-100 text-gray-600 border-gray-200';
  const amber = isDarkMode ? 'bg-amber-900/40 text-amber-300 border-amber-800/60' : 'bg-amber-50 text-amber-700 border-amber-200';
  return (
    <>
      {event.is_parent && (
        <span className={`${chip} ${blue}`}>
          <FiGitBranch size={10} /> Parent{info?.childCount ? ` · ${info.childCount} sub-event${info.childCount === 1 ? '' : 's'}` : ''}
        </span>
      )}
      {event.parent_event_id && (
        <span className={`${chip} ${gray}`} title={info?.parentName ? `Sub-event of ${info.parentName}` : undefined}>
          <FiCornerDownRight size={10} /> {info?.depth ? 'Sub-event' : `Sub-event of ${info?.parentName || 'parent'}`}
        </span>
      )}
      {event.fest_day && <span className={`${chip} ${gray}`}>Day {event.fest_day}</span>}
      {event.require_aadhar && <span className={`${chip} ${amber}`}>Aadhaar</span>}
    </>
  );
}
