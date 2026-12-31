import React from 'react';
import { FiTrash2 } from 'react-icons/fi';
import IconButton from '@/components/ui/IconButton';
import { control, rows as rowLines, td, th, thead } from '@/components/ui/styles';
import { COLUMNS, type EntryRow } from './entryRows';
import Select from '@/components/ui/Select';

interface Props {
  rows: EntryRow[];
  onChange: (index: number, row: EntryRow) => void;
  onRemove: (index: number) => void;
  /** Why a row cannot be added. */
  problem: (row: EntryRow, index: number) => string;
  /** With a stay, the gender must be known. */
  needsGender?: boolean;
}

/** People to add, every cell editable. */
export default function RowsTable({ rows, onChange, onRemove, problem, needsGender }: Props) {
  const needed = (column: (typeof COLUMNS)[number]) => Boolean(column.needed || (needsGender && column.key === 'gender'));
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className={thead}><tr>{COLUMNS.map((column) => <th key={column.key} className={th}><span className={needed(column) ? 'needed' : ''}>{column.title}</span></th>)}<th className={th}><span className="sr-only">Actions</span></th></tr></thead>
        <tbody className={rowLines}>
          {rows.map((row, index) => {
            const wrong = problem(row, index);
            return (
              <tr key={index}>
                {COLUMNS.map((column) => {
                  const change = (value: string) => onChange(index, { ...row, [column.key]: value });
                  return (
                    <td key={column.key} className={`${td} own-label px-2 align-top first:pl-4`}>
                      <span aria-hidden className={`mb-1 w-full text-left text-xs font-medium text-ink-2 sm:hidden ${needed(column) ? 'needed' : ''}`}>{column.title}</span>
                      {column.key === 'gender' ? (
                        <Select aria-label="Gender" aria-required={needed(column)} value={row.gender} onChange={(event) => change(event.target.value)} className="w-full min-w-28"><option value="">Not given</option><option value="MALE">Male</option><option value="FEMALE">Female</option></Select>
                      ) : (
                        <input aria-label={`${column.title}, row ${index + 1}`} aria-required={needed(column)} type={column.type || 'text'} value={row[column.key]} onChange={(event) => change(event.target.value)} className={`${control} w-full min-w-36`} />
                      )}
                      {column.key === 'name' && wrong && <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">{wrong}</span>}
                    </td>
                  );
                })}
                <td className={`${td} align-top`}><IconButton icon={FiTrash2} label="Remove this row" tone="danger" onClick={() => onRemove(index)} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
