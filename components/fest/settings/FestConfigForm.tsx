'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiCalendar, FiCheck, FiClock, FiDollarSign, FiEye, FiRefreshCw, FiRotateCcw, FiTag } from 'react-icons/fi';
import type { FestConfig } from '@/types/fest';
import { updateFestConfig } from '@/lib/festService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import { festCard, festInput, festLabel, festMuted, festPrimaryButton } from '../styles';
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

function Card({ dark, icon: Icon, title, subtitle, children }: { dark: boolean; icon: React.ElementType; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className={`p-5 md:p-6 ${festCard(dark)}`}>
      <header className={`flex items-start gap-3 mb-5 pb-4 border-b ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-500 shrink-0">
          <Icon size={18} />
        </div>
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          <p className={`text-xs mt-0.5 ${festMuted(dark)}`}>{subtitle}</p>
        </div>
      </header>
      {children}
    </section>
  );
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
      toast.error('Fix the highlighted fields before saving');
      return;
    }
    setSaving(true);
    try {
      const res = await updateFestConfig(toPayload(draft));
      onSaved(res.config);
      setDraft(toDraft(res.config));
      setShowErrors(false);
      toast.success('Fest settings saved');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save fest settings'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!canManage && (
        <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-semibold flex items-center gap-2">
          <FiEye size={14} /> View only. Only admins can change fest settings.
        </div>
      )}

      <Card dark={dark} icon={FiEye} title="Sales & visibility" subtitle="Control what the public website shows and sells.">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <ToggleSwitch
            label="Passes on sale"
            description="Approve to show passes on the website. While off, the catalog returns no passes."
            badge={draft.passes_on_sale ? 'Live' : 'Hidden'}
            isDark={dark}
            disabled={disabled}
            checked={draft.passes_on_sale}
            onChange={(checked) => patch({ passes_on_sale: checked })}
          />
          <ToggleSwitch
            label="Accommodation booking open"
            description="Show Basic and Pro beds on the website. Beds are always booked with a pass."
            badge={draft.accommodation_on_sale ? 'Open' : 'Closed'}
            isDark={dark}
            disabled={disabled}
            checked={draft.accommodation_on_sale}
            onChange={(checked) => patch({ accommodation_on_sale: checked })}
          />
          <ToggleSwitch
            label="Require Aadhaar for passes"
            description="Buyers must upload Aadhaar before checkout."
            badge={draft.require_aadhar_for_passes ? 'Required' : 'Optional'}
            isDark={dark}
            disabled={disabled}
            checked={draft.require_aadhar_for_passes}
            onChange={(checked) => patch({ require_aadhar_for_passes: checked })}
          />
          <ToggleSwitch
            label="Event participants may enter on their event day"
            description="People registered for an event on a fest day can enter that day even without a pass valid for it."
            badge={draft.event_day_entry ? 'Allowed' : 'Pass only'}
            isDark={dark}
            disabled={disabled}
            checked={draft.event_day_entry}
            onChange={(checked) => patch({ event_day_entry: checked })}
          />
          <ToggleSwitch
            label="Accept only the changing QR at the gate"
            description="Turn on only after the website shows the QR that changes every 30 seconds. The QR sent by email then stops working."
            badge={draft.live_qr_required ? 'Changing QR only' : 'Both accepted'}
            isDark={dark}
            disabled={disabled}
            checked={draft.live_qr_required}
            onChange={(checked) => patch({ live_qr_required: checked })}
          />
        </div>
        {warnings.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2 text-xs font-medium text-amber-500">
                <FiAlertTriangle size={13} className="mt-0.5 shrink-0" /> {warning}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card dark={dark} icon={FiTag} title="Tickets" subtitle="What attendees see, and how the gate treats people who go out.">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <ToggleSwitch
            label="Show tickets on the dashboard"
            description="On: everyone with a ticket sees it on their dashboard, even if the email failed. Off: they see “Ticket is not active yet”. Links in emails work either way."
            badge={draft.tickets_on_dashboard ? 'Shown' : 'Not active'}
            isDark={dark}
            disabled={disabled}
            checked={draft.tickets_on_dashboard}
            onChange={(checked) => patch({ tickets_on_dashboard: checked })}
          />
          <ToggleSwitch
            label="Allow re-entry"
            description="On: people can go out and come in again on the same day. Off: after an exit scan they must wait for their next valid day."
            badge={draft.allow_reentry ? 'Allowed' : 'Once a day'}
            isDark={dark}
            disabled={disabled}
            checked={draft.allow_reentry}
            onChange={(checked) => patch({ allow_reentry: checked })}
          />
        </div>
      </Card>

      <Card dark={dark} icon={FiCalendar} title="Fest days" subtitle="Gate windows for each day. Pass validity follows these windows.">
        <DayWindowsEditor days={draft.days} errors={visibleErrors} dark={dark} disabled={disabled} onChange={patchDay} />
      </Card>

      <Card dark={dark} icon={FiDollarSign} title="Pricing" subtitle="Prices in INR. Changes apply to new checkouts only.">
        <PricingEditor
          passPrices={draft.pass_prices}
          stayPrices={draft.accommodation_prices}
          errors={visibleErrors}
          dark={dark}
          disabled={disabled}
          onPassChange={(tier, value) => patch({ pass_prices: { ...draft.pass_prices, [tier]: value } })}
          onStayChange={(variant, value) => patch({ accommodation_prices: { ...draft.accommodation_prices, [variant]: value } })}
        />
      </Card>

      <Card dark={dark} icon={FiClock} title="Checkout & gate rehearsal" subtitle="How long unpaid checkouts hold beds and coupons, and an optional volunteer test window.">
        <div className="space-y-5">
          <div className="max-w-xs">
            <label className={festLabel}>Checkout hold (minutes)</label>
            <input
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
              <p className={`text-[11px] mt-1 ${festMuted(dark)}`}>Between 15 and 120. Unpaid checkouts expire after this.</p>
            )}
          </div>
          <TestWindowEditor value={draft} error={visibleErrors.test} dark={dark} disabled={disabled} onChange={patch} />
        </div>
      </Card>

      {config.updated_at && (
        <p className={`text-xs ${festMuted(dark)}`}>
          Last saved {formatIST(config.updated_at)}
          {config.updated_by ? <> by <span className="font-mono">{config.updated_by}</span></> : null}
        </p>
      )}

      {canManage && (
        <div
          className={`sticky bottom-0 z-10 flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl border shadow-lg ${
            dark ? 'bg-gray-800/95 border-violet-500/30' : 'bg-white/95 border-violet-200'
          }`}
        >
          <span className={`text-xs ${dirty ? 'text-violet-500 font-semibold' : festMuted(dark)}`}>
            {dirty ? 'You have unsaved changes.' : 'All changes saved.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={() => {
                setDraft(initial);
                setShowErrors(false);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              <FiRotateCcw size={14} /> Discard
            </button>
            <button type="button" disabled={!dirty || saving} onClick={save} className={festPrimaryButton}>
              {saving ? <FiRefreshCw className="animate-spin" size={16} /> : <FiCheck size={16} />}
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
