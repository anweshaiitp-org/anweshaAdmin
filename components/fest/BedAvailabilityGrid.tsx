import React from 'react';
import type { AccommodationVariant, BedAvailability, BedGender } from '@/types/fest';
import { ACCOMMODATION_HINTS, ACCOMMODATION_LABELS, ACCOMMODATION_VARIANTS, BED_GENDERS, GENDER_LABELS } from '@/lib/festConstants';
import { festInner, festMuted } from './styles';

interface BedAvailabilityGridProps {
  beds: BedAvailability[];
  dark: boolean;
}

const GENDER_BAR: Record<BedGender, string> = {
  MALE: 'bg-sky-500',
  FEMALE: 'bg-pink-500'
};

const findBeds = (beds: BedAvailability[], variant: AccommodationVariant, gender: BedGender) =>
  beds.find((entry) => entry.variant === variant && entry.gender === gender);

function GenderRow({ entry, gender, dark }: { entry?: BedAvailability; gender: BedGender; dark: boolean }) {
  const capacity = entry?.capacity || 0;
  const occupied = entry?.occupied || 0;
  const pct = capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold mb-1">
        <span className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${GENDER_BAR[gender]}`} />
          {GENDER_LABELS[gender]}
        </span>
        <span className="tabular-nums">
          {occupied} / {capacity} beds
        </span>
      </div>
      <div className={`h-2.5 rounded-full overflow-hidden ${dark ? 'bg-gray-700' : 'bg-gray-200'}`}>
        <div className={`h-full rounded-full transition-all duration-500 ${GENDER_BAR[gender]}`} style={{ width: `${pct}%` }} />
      </div>
      <div className={`flex justify-between text-[11px] mt-1 ${festMuted(dark)}`}>
        <span>
          <strong className={entry && entry.available === 0 && capacity > 0 ? 'text-rose-500' : 'text-emerald-500'}>{entry?.available || 0}</strong> available
        </span>
        <span>{entry?.rooms || 0} room{entry?.rooms === 1 ? '' : 's'}</span>
      </div>
    </div>
  );
}

export default function BedAvailabilityGrid({ beds, dark }: BedAvailabilityGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {ACCOMMODATION_VARIANTS.map((variant) => {
        const total = BED_GENDERS.reduce((sum, gender) => sum + (findBeds(beds, variant, gender)?.available || 0), 0);
        return (
          <div key={variant} className={`p-4 ${festInner(dark)}`}>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <p className="text-sm font-bold">{ACCOMMODATION_LABELS[variant]}</p>
                <p className={`text-[11px] ${festMuted(dark)}`}>{ACCOMMODATION_HINTS[variant]}</p>
              </div>
              <span className="text-xs font-bold text-violet-500 whitespace-nowrap">{total} free</span>
            </div>
            <div className="space-y-3">
              {BED_GENDERS.map((gender) => (
                <GenderRow key={gender} entry={findBeds(beds, variant, gender)} gender={gender} dark={dark} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
