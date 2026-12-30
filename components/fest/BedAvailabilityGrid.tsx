import React from 'react';
import type { BedAvailability, BedGender } from '@/types/fest';
import { BED_GENDERS, GENDER_LABELS } from '@/lib/festConstants';
import { festInner, festMuted } from './styles';

interface BedAvailabilityGridProps {
  beds: BedAvailability[];
}


function GenderRow({ entry, gender }: { entry?: BedAvailability; gender: BedGender }) {
  const capacity = entry?.capacity || 0;
  const occupied = entry?.occupied || 0;
  const pct = capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold mb-1">
        <span className="flex items-center gap-2">
          {GENDER_LABELS[gender]}
        </span>
        <span className="tabular-nums">
          {occupied} / {capacity} beds
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-accent/12">
        <div className={`motion-grow h-full rounded-full transition-[width] duration-500 ${capacity > 0 && !entry?.available ? 'bg-rose-500' : 'bg-accent'}`} style={{ width: `${pct}%` }} />
      </div>
      <div className={`flex justify-between text-xs mt-1 ${festMuted()}`}>
        <span>
          <strong className={entry && entry.available === 0 && capacity > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>{entry?.available || 0}</strong> available
        </span>
        <span>{entry?.rooms || 0} room{entry?.rooms === 1 ? '' : 's'}</span>
      </div>
    </div>
  );
}

export default function BedAvailabilityGrid({ beds }: BedAvailabilityGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {BED_GENDERS.map((gender) => (
        <div key={gender} className={`p-4 ${festInner()}`}>
          <GenderRow entry={beds.find((entry) => entry.gender === gender)} gender={gender} />
        </div>
      ))}
    </div>
  );
}
