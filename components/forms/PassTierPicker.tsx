import React from 'react';
import { FiCheck } from 'react-icons/fi';
import type { PassTier } from '@/types/fest';
import { PASS_TIER_HINTS, PASS_TIER_LABELS, PASS_TIERS } from '@/lib/festConstants';

interface PassTierPickerProps {
  value: PassTier[];
  dark: boolean;
  disabled?: boolean;
  onChange: (tiers: PassTier[]) => void;
}

export default function PassTierPicker({ value, dark, disabled, onChange }: PassTierPickerProps) {
  const toggle = (tier: PassTier) =>
    onChange(value.includes(tier) ? value.filter((entry) => entry !== tier) : PASS_TIERS.filter((entry) => entry === tier || value.includes(entry)));

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {PASS_TIERS.map((tier) => {
          const active = value.includes(tier);
          return (
            <button
              key={tier}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => toggle(tier)}
              title={PASS_TIER_HINTS[tier]}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                active
                  ? 'bg-amber-500 border-amber-500 text-white'
                  : dark
                  ? 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-600'
                  : 'bg-gray-50 border-gray-300 text-gray-700 hover:border-gray-400'
              }`}
            >
              {active && <FiCheck size={12} />}
              {PASS_TIER_LABELS[tier]}
              <span className={`font-normal ${active ? 'text-amber-100' : dark ? 'text-gray-500' : 'text-gray-400'}`}>· {PASS_TIER_HINTS[tier]}</span>
            </button>
          );
        })}
      </div>
      <p className={`text-[11px] mt-1.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
        {value.length === 0 ? 'No restriction: members can pick any pass.' : `Members can only pick: ${value.map((tier) => PASS_TIER_LABELS[tier]).join(', ')}.`}
      </p>
    </div>
  );
}
