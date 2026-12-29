import React from 'react';
import { ACCOMMODATION_LABEL, PASS_LABEL } from '@/lib/festConstants';
import type { DraftErrors } from './configDraft';
import { festInput, festLabel, festMuted } from '../styles';

interface PricingEditorProps {
  passPrice: string;
  stayPrice: string;
  errors: DraftErrors;
  dark: boolean;
  disabled: boolean;
  onPassChange: (value: string) => void;
  onStayChange: (value: string) => void;
}

function PriceField({ label, hint, value, error, dark, disabled, onChange }: { label: string; hint: string; value: string; error?: string; dark: boolean; disabled: boolean; onChange: (value: string) => void }) {
  return (
    <div>
      <label className={`${festLabel} needed`}>{label}</label>
      <div className="relative">
        <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${festMuted(dark)}`}>₹</span>
        <input aria-required
          type="number"
          min={0}
          max={100000}
          step="1"
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={festInput(dark, { invalid: Boolean(error), icon: true })}
        />
      </div>
      {error ? <p className="text-xs font-semibold text-rose-500 mt-1">{error}</p> : <p className={`text-xs mt-1 ${festMuted(dark)}`}>{hint}</p>}
    </div>
  );
}

export default function PricingEditor({ passPrice, stayPrice, errors, dark, disabled, onPassChange, onStayChange }: PricingEditorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <PriceField
        label={PASS_LABEL}
        hint="The only pass. It covers all three days."
        value={passPrice}
        error={errors.pass_price}
        dark={dark}
        disabled={disabled}
        onChange={onPassChange}
      />
      <PriceField
        label={ACCOMMODATION_LABEL}
        hint="Flat price for all three days. Always bought together with a pass."
        value={stayPrice}
        error={errors.accommodation_price}
        dark={dark}
        disabled={disabled}
        onChange={onStayChange}
      />
    </div>
  );
}
