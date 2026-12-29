'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle } from 'react-icons/fi';
import type { FestConfig } from '@/types/fest';
import { updateFestConfig } from '@/lib/festService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import SaveBar from '@/components/ui/SaveBar';
import Section from '@/components/ui/Section';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import { festInput, festLabel, festMuted } from '../styles';
import { draftWarnings, toDraft, toPayload, validateDraft, type ConfigDraft, type DayDraft } from './configDraft';
import DayWindowsEditor from './DayWindowsEditor';
import PricingEditor from './PricingEditor';
import TestWindowEditor from './TestWindowEditor';

interface FestConfigFormProps {
  config: FestConfig;
  dark: boolean;
  canManage: boolean;
  onSaved: (config: FestConfig) => void;
}

export default function FestConfigForm({ config, dark, canManage, onSaved }: FestConfigFormProps) {
  const initial = useMemo(() => toDraft(config), [config]);
  const [draft, setDraft] = useState<ConfigDraft>(initial);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const errors = useMemo(() => validateDraft(draft), [draft]);
  const warnings = useMemo(() => draftWarnings(draft), [draft]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(initial), [draft, initial]);
  const visibleErrors = showErrors ? errors : {};
  const disabled = !canManage || saving;

  const patch = (update: Partial<ConfigDraft>) => setDraft((current) => ({ ...current, ...update }));
  const patchDay = (day: DayDraft) => setDraft((current) => ({ ...current, days: current.days.map((entry) => (entry.day === day.day ? day : entry)) }));

  const save = async () => {
    setShowErrors(true);
    if (Object.keys(errors).length) {
      toast.error('Correct the marked fields.');
      return;
    }
    setSaving(true);
    try {
      const res = await updateFestConfig(toPayload(draft));
      onSaved(res.config);
      setDraft(toDraft(res.config));
      setShowErrors(false);
      toast.success('Settings saved.');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save fest settings'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!canManage && <p className="text-sm text-ink-2">You can look at these settings, but not change them.</p>}

      <Section title="Sales and visibility">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <ToggleSwitch
            label="Passes on sale"
            description="The website shows and sells passes."
            disabled={disabled}
            checked={draft.passes_on_sale}
            onChange={(checked) => patch({ passes_on_sale: checked })}
          />
          <ToggleSwitch
            label="Stays on sale"
            description="The website sells stays, always with a pass."
            disabled={disabled}
            checked={draft.accommodation_on_sale}
            onChange={(checked) => patch({ accommodation_on_sale: checked })}
          />
          <ToggleSwitch
            label="Aadhaar needed for passes"
            description="Buyers upload it before they pay."
            disabled={disabled}
            checked={draft.require_aadhar_for_passes}
            onChange={(checked) => patch({ require_aadhar_for_passes: checked })}
          />
          <ToggleSwitch
            label="Entry with an event only"
            description="People with an event can come in on the day of that event, without a pass."
            disabled={disabled}
            checked={draft.event_day_entry}
            onChange={(checked) => patch({ event_day_entry: checked })}
          />
        </div>
        {warnings.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-300">
                <FiAlertTriangle size={13} className="mt-0.5 shrink-0" /> {warning}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tickets">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <ToggleSwitch
            label="Tickets on the website"
            description="People see their ticket when they sign in. Links in emails work either way."
            disabled={disabled}
            checked={draft.tickets_on_dashboard}
            onChange={(checked) => patch({ tickets_on_dashboard: checked })}
          />
          <ToggleSwitch
            label="Allow re-entry"
            description="People can go out and come in again on the same day."
            disabled={disabled}
            checked={draft.allow_reentry}
            onChange={(checked) => patch({ allow_reentry: checked })}
          />
        </div>
      </Section>

      <Section title="Fest days">
        <DayWindowsEditor days={draft.days} errors={visibleErrors} dark={dark} disabled={disabled} onChange={patchDay} />
      </Section>

      <Section title="Pricing">
        <PricingEditor
          passPrice={draft.pass_price}
          stayPrice={draft.accommodation_price}
          errors={visibleErrors}
          dark={dark}
          disabled={disabled}
          onPassChange={(value) => patch({ pass_price: value })}
          onStayChange={(value) => patch({ accommodation_price: value })}
        />
      </Section>

      <Section title="Checkout and gate test">
        <div className="space-y-5">
          <div className="max-w-xs">
            <label className={`${festLabel} needed`}>Checkout hold (minutes)</label>
            <input aria-required
              type="number"
              min={15}
              max={120}
              step={1}
              value={draft.checkout_hold_minutes}
              disabled={disabled}
              onChange={(event) => patch({ checkout_hold_minutes: event.target.value })}
              className={festInput(dark, { invalid: Boolean(visibleErrors.hold) })}
            />
            {visibleErrors.hold ? (
              <p className="text-xs font-semibold text-rose-500 mt-1">{visibleErrors.hold}</p>
            ) : (
              <p className={`text-xs mt-1 ${festMuted(dark)}`}>15 to 120. Beds and coupons are held this long.</p>
            )}
          </div>
          <TestWindowEditor value={draft} error={visibleErrors.test} dark={dark} disabled={disabled} onChange={patch} />
        </div>
      </Section>

      {config.updated_at && (
        <p className={`text-xs ${festMuted(dark)}`}>
          Last saved {formatIST(config.updated_at)}
          {config.updated_by ? <> by <span className="font-mono">{config.updated_by}</span></> : null}
        </p>
      )}

      <SaveBar shown={canManage && dirty} busy={saving} onDiscard={() => { setDraft(initial); setShowErrors(false); }} onSave={() => void save()} />
    </div>
  );
}
