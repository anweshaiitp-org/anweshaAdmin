'use client';

import React, { useMemo } from 'react';
import { groupPermissions, permissionLabel, type Permission } from '@/lib/access';
import Section from '@/components/ui/Section';

interface Props { catalogue: Permission[]; chosen: Permission[]; onChange: (chosen: Permission[]) => void; disabled?: boolean }

export default function PermissionPicker({ catalogue, chosen, onChange, disabled }: Props) {
  const groups = useMemo(() => Object.entries(groupPermissions(catalogue)), [catalogue]);
  const held = new Set(chosen);
  const set = (list: Permission[], on: boolean) => onChange(on ? [...new Set([...chosen, ...list])] : chosen.filter((item) => !list.includes(item)));

  return (
    <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
      {groups.map(([name, list]) => {
        const count = list.filter((item) => held.has(item)).length;
        return (
          <Section
            key={name}
            className="mb-4 break-inside-avoid"
            title={<>{name} <span className="font-normal tabular-nums text-ink-3">{count}/{list.length}</span></>}
            action={!disabled && (
              <button type="button" onClick={() => set(list, count < list.length)} className="text-sm font-medium text-accent-ink hover:underline">{count < list.length ? 'All' : 'None'}</button>
            )}
          >
            <div className="space-y-2.5">
              {list.map((permission) => (
                <label key={permission} data-tip={permission} className={`flex items-start gap-2.5 text-sm ${disabled ? 'opacity-70' : 'cursor-pointer'}`}>
                  <input type="checkbox" checked={held.has(permission)} disabled={disabled} onChange={(event) => set([permission], event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
                  {permissionLabel(permission)}
                </label>
              ))}
            </div>
          </Section>
        );
      })}
    </div>
  );
}
