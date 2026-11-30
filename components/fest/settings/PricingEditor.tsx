import React from 'react';
import type { AccommodationVariant, PassTier } from '@/types/fest';
import {
  ACCOMMODATION_HINTS,
  ACCOMMODATION_LABELS,
  ACCOMMODATION_VARIANTS,
  PASS_TIER_HINTS,
  PASS_TIER_LABELS,
  PASS_TIERS
} from '@/lib/festConstants';
import type { DraftErrors } from './configDraft';
import { festInput, festLabel, festMuted } from '../styles';

interface PricingEditorProps {
  passPrices: Record<PassTier, string>;
  stayPrices: Record<AccommodationVariant, string>;
  errors: DraftErrors;
  dark: boolean;
  disabled: boolean;
  onPassChange: (tier: PassTier, value: string) => void;
  onStayChange: (variant: AccommodationVariant, value: string) => void;
}

function PriceField({ label, hint, value, error, dark, disabled, onChange }: { label: string; hint: string; value: string; error?: string; dark: boolean; disabled: boolean; onChange: (value: string) => void }) {
  return (
    <div>
      <label className={festLabel}>{label}</label>
      <div className="relative">
        <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${festMuted(dark)}`}>₹</span>
        <input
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
      {error ? <p className="text-xs font-semibold text-rose-500 mt-1">{error}</p> : <p className={`text-[11px] mt-1 ${festMuted(dark)}`}>{hint}</p>}
    </div>
  );
}

export default function PricingEditor({ passPrices, stayPrices, errors, dark, disabled, onPassChange, onStayChange }: PricingEditorProps) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-bold mb-3">Fest passes</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PASS_TIERS.map((tier) => (
            <PriceField
              key={tier}
              label={PASS_TIER_LABELS[tier]}
              hint={PASS_TIER_HINTS[tier]}
              value={passPrices[tier]}
              error={errors[`pass-${tier}`]}
              dark={dark}
              disabled={disabled}
              onChange={(value) => onPassChange(tier, value)}
            />
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-bold mb-1">Accommodation</p>
        <p className={`text-[11px] mb-3 ${festMuted(dark)}`}>Flat price for all three days. Always bought together with a pass.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ACCOMMODATION_VARIANTS.map((variant) => (
            <PriceField
              key={variant}
              label={`${ACCOMMODATION_LABELS[variant]} bed`}
              hint={ACCOMMODATION_HINTS[variant]}
              value={stayPrices[variant]}
              error={errors[`stay-${variant}`]}
              dark={dark}
              disabled={disabled}
              onChange={(value) => onStayChange(variant, value)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
