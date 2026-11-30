import React from 'react';
import type { FestDayNumber } from '@/types/fest';
import { FEST_DAYS } from '@/lib/festConstants';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import type { ConfigDraft } from './configDraft';
import { festInput, festLabel, festMuted } from '../styles';

type TestFields = Pick<ConfigDraft, 'test_enabled' | 'test_day' | 'test_opens' | 'test_closes'>;

interface TestWindowEditorProps {
  value: TestFields;
  error?: string;
  dark: boolean;
  disabled: boolean;
  onChange: (value: Partial<TestFields>) => void;
}

export default function TestWindowEditor({ value, error, dark, disabled, onChange }: TestWindowEditorProps) {
  return (
    <div className="space-y-3">
      <ToggleSwitch
        label="Gate rehearsal window"
        description="Lets volunteers rehearse gate scanning before the fest. During this window the gate treats the chosen day as live. Clear it after the rehearsal."
        badge={value.test_enabled ? 'Set' : 'Off'}
        isDark={dark}
        size="sm"
        disabled={disabled}
        checked={value.test_enabled}
        onChange={(checked) => onChange({ test_enabled: checked })}
      />
      {value.test_enabled && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className={festLabel}>Acts as</label>
            <select
              value={value.test_day}
              disabled={disabled}
              onChange={(event) => onChange({ test_day: Number(event.target.value) as FestDayNumber })}
              className={festInput(dark)}
            >
              {FEST_DAYS.map((day) => (
                <option key={day} value={day}>
                  Day {day}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={festLabel}>Starts (IST)</label>
            <input
              type="datetime-local"
              value={value.test_opens}
              disabled={disabled}
              onChange={(event) => onChange({ test_opens: event.target.value })}
              className={festInput(dark)}
            />
          </div>
          <div>
            <label className={festLabel}>Ends (IST)</label>
            <input
              type="datetime-local"
              value={value.test_closes}
              disabled={disabled}
              onChange={(event) => onChange({ test_closes: event.target.value })}
              className={festInput(dark)}
            />
          </div>
        </div>
      )}
      {error ? <p className="text-xs font-semibold text-rose-500">{error}</p> : value.test_enabled && <p className={`text-[11px] ${festMuted(dark)}`}>Turning this off and saving clears the rehearsal window.</p>}
    </div>
  );
}
