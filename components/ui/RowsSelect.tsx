import React from 'react';
import { ROWS } from '@/hooks/usePaged';
import { control } from './styles';

/** How many rows a table shows at once, next to the filters of every long list. */
export default function RowsSelect({ value, onChange, className = '' }: { value: number; onChange: (size: number) => void; className?: string }) {
  return (
    <select aria-label="Rows per page" data-tip="Rows per page" value={value} onChange={(event) => onChange(Number(event.target.value))} className={`${control} ${className}`}>
      {ROWS.map((size) => <option key={size} value={size}>{size} rows</option>)}
    </select>
  );
}
