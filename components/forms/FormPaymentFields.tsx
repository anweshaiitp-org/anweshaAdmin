import React from 'react';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import { PAYMENT_LINK_HINT, PAYMENT_LINK_LABEL, PAYMENT_LINK_PLACEHOLDER } from '@/lib/paymentLinks';
import type { CustomFormDetail } from '@/types/forms';
import type { FormDraft, FormDraftErrors } from './formDraft';
import { groupShare, shareText } from './groupShare';
import { formError, formHint, formInput, formLabel } from './formStyles';

interface FormPaymentFieldsProps {
  draft: FormDraft;
  errors: FormDraftErrors;
  dark?: boolean;
  /** The saved form, when an existing one is changed. */
  form?: Pick<CustomFormDetail, 'prepaid_used' | 'current_uses'>;
  onPatch: (patch: Partial<FormDraft>) => void;
}

function PaymentLinkInput({ draft, errors, dark, onPatch }: FormPaymentFieldsProps) {
  return (
    <div>
      <label className={formLabel}>{PAYMENT_LINK_LABEL}</label>
      <input
        type="url"
        inputMode="url"
        value={draft.payment_link}
        onChange={(event) => onPatch({ payment_link: event.target.value })}
        placeholder={PAYMENT_LINK_PLACEHOLDER}
        className={`${formInput(dark, Boolean(errors.payment_link))} font-mono text-xs`}
      />
      {errors.payment_link ? <p className={formError}>{errors.payment_link}</p> : <p className={formHint(dark)}>{PAYMENT_LINK_HINT}</p>}
    </div>
  );
}

function GroupPayment({ draft, errors, dark, form, onPatch }: FormPaymentFieldsProps) {
  const next = groupShare({ ...form, prepaid_amount: Number(draft.prepaid_amount), max_capacity: Number(draft.max_capacity) });
  return (
    <div className="max-w-sm">
      <label className={`${formLabel} needed`}>Amount paid (₹)</label>
      <input aria-required
        type="number"
        min={1}
        value={draft.prepaid_amount}
        onChange={(event) => onPatch({ prepaid_amount: event.target.value })}
        className={formInput(dark, Boolean(errors.prepaid_amount))}
      />
      {errors.prepaid_amount ? (
        <p className={formError}>{errors.prepaid_amount}</p>
      ) : (
        <p className={formHint(dark)}>Everything the group has paid so far, not only a new part. {next ? shareText(next, Boolean(form?.current_uses)) : 'It is shared equally by all places.'}</p>
      )}
    </div>
  );
}

export default function FormPaymentFields(props: FormPaymentFieldsProps) {
  const { draft, dark, onPatch } = props;
  const type = draft.form_type;
  const showReference = type === 'EVENT' || type === 'GROUP';
  return (
    <div className="space-y-3">
      {type === 'GROUP' && <GroupPayment {...props} />}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {type === 'EVENT' && (
          <ToggleSwitch
            label="Prepaid"
            description="Submissions are registered as paid without online payment."
            isDark={dark}
            size="sm"
            checked={draft.is_prepaid}
            onChange={(checked) => onPatch({ is_prepaid: checked })}
          />
        )}
        <ToggleSwitch
          label="Open for registration"
          description="When off, the link shows a closed message."
          isDark={dark}
          size="sm"
          checked={draft.is_active}
          onChange={(checked) => onPatch({ is_active: checked })}
        />
      </div>
      {showReference && (
        <div>
          <label className={formLabel}>Transaction ID (optional)</label>
          <input
            value={draft.transaction_id}
            onChange={(event) => onPatch({ transaction_id: event.target.value })}
            placeholder="e.g. TXN-2027-99120 or UPI reference"
            className={formInput(dark)}
          />
          <p className={formHint(dark)}>Reference for the offline or sponsor payment. Must be unique across all forms.</p>
        </div>
      )}
      {type === 'CONTINGENT' && <PaymentLinkInput {...props} />}
    </div>
  );
}
