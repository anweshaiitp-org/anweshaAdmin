import React from 'react';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import type { FormDraft } from './formDraft';
import { formHint, formInput, formLabel } from './formStyles';

interface FormPaymentFieldsProps {
  draft: FormDraft;
  dark: boolean;
  onPatch: (patch: Partial<FormDraft>) => void;
}

const PREPAID_HINTS: Record<FormDraft['form_type'], string> = {
  EVENT: 'Submissions are registered as paid without online payment.',
  GROUP: 'Paid offline in advance. Leader checkouts settle immediately without online payment.',
  CONTINGENT: 'Paid offline in advance. Leader checkouts settle immediately without online payment.'
};

export default function FormPaymentFields({ draft, dark, onPatch }: FormPaymentFieldsProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ToggleSwitch
          label="Prepaid"
          description={PREPAID_HINTS[draft.form_type]}
          isDark={dark}
          size="sm"
          checked={draft.is_prepaid}
          onChange={(checked) => onPatch({ is_prepaid: checked })}
        />
        <ToggleSwitch
          label="Active"
          description="When off, the link shows a closed message."
          isDark={dark}
          size="sm"
          checked={draft.is_active}
          onChange={(checked) => onPatch({ is_active: checked })}
        />
      </div>
      <div>
        <label className={formLabel}>Transaction ID {draft.is_prepaid ? '' : '(optional)'}</label>
        <input
          value={draft.transaction_id}
          onChange={(event) => onPatch({ transaction_id: event.target.value })}
          placeholder="e.g. TXN-2027-99120 or UPI reference"
          className={formInput(dark)}
        />
        <p className={formHint(dark)}>Reference for the offline or sponsor payment. Must be unique across all forms.</p>
      </div>
    </div>
  );
}
