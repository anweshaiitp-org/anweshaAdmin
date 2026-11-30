import React from 'react';
import { FiFileText, FiUsers, FiFlag } from 'react-icons/fi';
import type { FormType } from '@/types/fest';
import { FORM_TYPE_HINTS, FORM_TYPE_LABELS, FORM_TYPES } from '@/lib/festConstants';

const ICONS: Record<FormType, React.ElementType> = {
  EVENT: FiFileText,
  GROUP: FiUsers,
  CONTINGENT: FiFlag
};

interface FormTypeSelectorProps {
  value: FormType;
  dark: boolean;
  onChange: (type: FormType) => void;
}

export default function FormTypeSelector({ value, dark, onChange }: FormTypeSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Form type" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {FORM_TYPES.map((type) => {
        const Icon = ICONS[type];
        const active = value === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(type)}
            className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
              active
                ? 'border-amber-500 bg-amber-500/10'
                : dark
                ? 'border-gray-700 bg-gray-900 hover:border-gray-600'
                : 'border-gray-200 bg-gray-50 hover:border-gray-300'
            }`}
          >
            <span className={`flex items-center gap-2 text-sm font-bold ${active ? 'text-amber-500' : ''}`}>
              <Icon size={15} /> {FORM_TYPE_LABELS[type]}
            </span>
            <span className={`block text-[11px] mt-1 leading-snug ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{FORM_TYPE_HINTS[type]}</span>
          </button>
        );
      })}
    </div>
  );
}
