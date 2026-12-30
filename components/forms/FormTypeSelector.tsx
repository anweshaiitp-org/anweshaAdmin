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
  onChange: (type: FormType) => void;
}

export default function FormTypeSelector({ value, onChange }: FormTypeSelectorProps) {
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
            className={`rounded-lg border p-3 text-left transition-colors ${active ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'}`}
          >
            <span className={`flex items-center gap-2 text-sm font-semibold ${active ? 'text-accent-ink' : ''}`}>
              <Icon size={15} /> <span className="flex-1">{FORM_TYPE_LABELS[type]}</span>
              <span aria-hidden className={`choice ${active ? 'choice-on' : ''}`} />
            </span>
            <span className="block text-xs mt-1 leading-snug text-ink-3">{FORM_TYPE_HINTS[type]}</span>
          </button>
        );
      })}
    </div>
  );
}
