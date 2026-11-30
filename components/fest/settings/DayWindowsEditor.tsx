import React from 'react';
import { FiMoon } from 'react-icons/fi';
import type { DayDraft, DraftErrors } from './configDraft';
import { crossesMidnightIST, formatDuration, hoursBetween, istInputToIso } from '@/lib/festFormat';
import { festInput, festLabel, festMuted } from '../styles';

interface DayWindowsEditorProps {
  days: DayDraft[];
  errors: DraftErrors;
  dark: boolean;
  disabled: boolean;
  onChange: (day: DayDraft) => void;
}

const DAY_HINTS: Record<number, string> = {
  1: '3-Day passes',
  2: '2-Day and 3-Day passes',
  3: 'All passes (main pronite)'
};

function WindowSummary({ day, dark }: { day: DayDraft; dark: boolean }) {
  if (!day.opens || !day.closes) {
    return <span className={`text-[11px] ${festMuted(dark)}`}>Not configured</span>;
  }
  const opens = istInputToIso(day.opens);
  const closes = istInputToIso(day.closes);
  const hours = hoursBetween(opens, closes);
  if (hours === null || hours <= 0) return null;
  return (
    <span className={`text-[11px] flex items-center gap-1.5 ${festMuted(dark)}`}>
      {formatDuration(hours)} window
      {crossesMidnightIST(opens, closes) && (
        <span className="inline-flex items-center gap-1 text-violet-500 font-semibold">
          <FiMoon size={11} /> crosses midnight
        </span>
      )}
    </span>
  );
}

export default function DayWindowsEditor({ days, errors, dark, disabled, onChange }: DayWindowsEditorProps) {
  return (
    <div className="space-y-3">
      {days.map((day) => {
        const error = errors[`day-${day.day}`];
        return (
          <div key={day.day} className={`p-4 rounded-xl border ${error ? 'border-rose-500/60' : dark ? 'border-gray-700/60' : 'border-gray-200'} ${dark ? 'bg-gray-900/60' : 'bg-gray-50'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-sm font-bold">Day {day.day}</p>
                <p className={`text-[11px] ${festMuted(dark)}`}>Valid for {DAY_HINTS[day.day]}</p>
              </div>
              <WindowSummary day={day} dark={dark} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className={festLabel}>Label</label>
                <input
                  value={day.label}
                  maxLength={60}
                  disabled={disabled}
                  onChange={(event) => onChange({ ...day, label: event.target.value })}
                  className={festInput(dark)}
                />
              </div>
              <div>
                <label className={festLabel}>Gates open (IST)</label>
                <input
                  type="datetime-local"
                  value={day.opens}
                  disabled={disabled}
                  onChange={(event) => onChange({ ...day, opens: event.target.value })}
                  className={festInput(dark)}
                />
              </div>
              <div>
                <label className={festLabel}>Gates close (IST)</label>
                <input
                  type="datetime-local"
                  value={day.closes}
                  disabled={disabled}
                  onChange={(event) => onChange({ ...day, closes: event.target.value })}
                  className={festInput(dark)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between mt-2 gap-3">
              {error ? <p className="text-xs font-semibold text-rose-500">{error}</p> : <span />}
              {!disabled && (day.opens || day.closes) && (
                <button
                  type="button"
                  onClick={() => onChange({ ...day, opens: '', closes: '' })}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Clear window
                </button>
              )}
            </div>
          </div>
        );
      })}
      <p className={`text-[11px] ${festMuted(dark)}`}>
        Times are India Standard Time. A window may run past midnight (for example 08:00 to 02:00 next day), must be at most 36 hours and must not overlap the next day.
      </p>
    </div>
  );
}
