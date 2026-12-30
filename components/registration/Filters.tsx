import React from 'react';
import Select from '@/components/ui/Select';

const PAYMENT = [['ALL', 'All payments'], ['PAID', 'Paid'], ['UNPAID', 'Unpaid'], ['PENDING', 'Pending'], ['CANCELLED', 'Cancelled'], ['FAILED', 'Failed']];
const ID_CARD = [['ALL', 'All ID cards'], ['VERIFIED', 'Verified'], ['PENDING', 'Waiting for a check'], ['UPLOADED', 'Uploaded'], ['REJECTED', 'Rejected'], ['NOT_UPLOADED', 'No ID card'], ['NOT_REQUIRED', 'Not needed']];

function Filter({ name, options, value, onChange }: { name: string; options: string[][]; value: string; onChange: (value: string) => void }) {
  return (
    <Select dots aria-label={name} value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0">
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </Select>
  );
}
export const PaymentFilter = (props: { value: string; onChange: (value: string) => void }) => <Filter name="Payment" options={PAYMENT} {...props} />;
export const IdCardFilter = (props: { value: string; onChange: (value: string) => void }) => <Filter name="ID card" options={ID_CARD} {...props} />;
