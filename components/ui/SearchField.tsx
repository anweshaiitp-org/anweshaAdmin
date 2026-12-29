import React from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import { control } from './styles';

export default function SearchField({ value, onChange, placeholder, className = '' }: { value: string; onChange: (value: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={`relative w-full ${className}`}>
      <FiSearch size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input type="text" inputMode="search" enterKeyHint="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} className={`${control} w-full pl-9 pr-9`} />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search" data-tip="Clear search" className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-ink-3 hover:text-ink">
          <FiX size={15} />
        </button>
      )}
    </div>
  );
}
