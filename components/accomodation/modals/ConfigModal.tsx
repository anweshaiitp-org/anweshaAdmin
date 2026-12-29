'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { updateAccommodationConfig } from '@/lib/accommodationService';
import { errorText } from '@/lib/format';
import type { AccommodationConfig } from '@/types/accommodation';
import Dialog from '@/components/ui/Dialog';
import Field, { Check } from '@/components/ui/Field';
import { control, primary, secondary } from '@/components/ui/styles';

const NUMBERS = [
  { name: 'cost_per_day', title: 'Price for a day (₹)', min: 0 },
  { name: 'payment_deadline_hours', title: 'Hours to pay', min: 1 },
  { name: 'global_male_capacity', title: 'Beds for men in total', min: 0 },
  { name: 'global_female_capacity', title: 'Beds for women in total', min: 0 },
] as const;

/** Opened only with settings that were really loaded, so nothing is overwritten with a guess. */
export default function ConfigModal({ config, onClose, onDone }: { config: AccommodationConfig; onClose: () => void; onDone: () => void }) {
  const [open, setOpen] = useState(config.is_requests_open);
  const [values, setValues] = useState(() => Object.fromEntries(NUMBERS.map(({ name }) => [name, config[name] === undefined ? '' : String(config[name])])) as Record<(typeof NUMBERS)[number]['name'], string>);
  const [saving, setSaving] = useState(false);
  const changed = NUMBERS.filter(({ name }) => values[name] !== '' && Number(values[name]) !== config[name]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateAccommodationConfig({ ...(open !== config.is_requests_open && { is_requests_open: open }), ...Object.fromEntries(changed.map(({ name }) => [name, Number(values[name])])) });
      toast.success('Settings saved.');
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'The settings could not be saved.'));
      setSaving(false);
    }
  };

  return (
    <Dialog
      title="Accommodation settings"
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="stay-settings" className={primary} disabled={saving || (changed.length === 0 && open === config.is_requests_open)}>{saving ? 'Saving' : 'Save'}</button>
        </>
      }
    >
      <form id="stay-settings" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Check title="Accept new requests" checked={open} onChange={setOpen} className="sm:col-span-2" />
        {NUMBERS.map(({ name, title, min }) => (
          <Field key={name} title={title} needed={config[name] !== undefined}><input type="number" min={min} step={1} required={config[name] !== undefined} value={values[name]} onChange={(event) => setValues({ ...values, [name]: event.target.value })} className={`${control} w-full`} /></Field>
        ))}
      </form>
    </Dialog>
  );
}
