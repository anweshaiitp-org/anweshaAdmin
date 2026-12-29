import React from 'react';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import { PAYMENT_LINK_HINT, PAYMENT_LINK_LABEL, PAYMENT_LINK_PLACEHOLDER } from '@/lib/paymentLinks';
import type { PaymentMode } from '@/types/forms';
import type { FormDraft, FormDraftErrors } from './formDraft';
import { formError, formHint, formInput, formLabel } from './formStyles';

interface FormPaymentFieldsProps {
  draft: FormDraft;
  errors: FormDraftErrors;
  dark?: boolean;
  onPatch: (patch: Partial<FormDraft>) => void;
}

const MODES: Array<{ value: PaymentMode; label: string; hint: string }> = [
  { value: 'ATOMPAY', label: 'AtomPay', hint: 'The leader pays the total online at checkout.' },
  { value: 'LINK', label: 'Custom link', hint: 'The leader pays on your link and enters the payment ID. You confirm it.' },
  { value: 'DIRECT', label: 'Paid directly', hint: 'They already paid the team. Bookings use up that amount and stop when it is spent.' }
];

function PaymentLinkInput({ draft, errors, dark, onPatch }: FormPaymentFieldsProps) {
  return (
    <div>
      <label className={`${formLabel} ${draft.form_type === 'GROUP' ? 'needed' : ''}`}>{draft.form_type === 'GROUP' ? 'Payment link' : PAYMENT_LINK_LABEL}</label>
      <input aria-required={draft.form_type === 'GROUP'}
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

function GroupPayment(props: FormPaymentFieldsProps) {
  const { draft, errors, dark, onPatch } = props;
  return (
    <fieldset className="space-y-3">
      <legend className={formLabel}>How does this group pay?</legend>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {MODES.map((mode) => {
          const selected = draft.payment_mode === mode.value;
          return (
            <label
              key={mode.value}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold ${
                selected ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line text-ink-2 hover:border-line-strong'
              }`}
            >
              <input
                type="radio"
                name="payment_mode"
                value={mode.value}
                checked={selected}
                onChange={() => onPatch({ payment_mode: mode.value })}
                className="accent-[var(--accent)]"
              />
              {mode.label}
            </label>
          );
        })}
      </div>
      <p className={formHint(dark)}>{MODES.find((mode) => mode.value === draft.payment_mode)?.hint}</p>
      {draft.payment_mode === 'LINK' && <PaymentLinkInput {...props} />}
      {draft.payment_mode === 'DIRECT' && (
        <div className="max-w-sm">
          <label className={`${formLabel} needed`}>Amount paid (₹)</label>
          <input aria-required
            type="number"
            min={1}
            value={draft.prepaid_amount}
            onChange={(event) => onPatch({ prepaid_amount: event.target.value })}
            className={formInput(dark, Boolean(errors.prepaid_amount))}
          />
          {errors.prepaid_amount && <p className={formError}>{errors.prepaid_amount}</p>}
        </div>
      )}
    </fieldset>
  );
}

export default function FormPaymentFields(props: FormPaymentFieldsProps) {
  const { draft, dark, onPatch } = props;
  const type = draft.form_type;
  const showReference = type === 'EVENT' || (type === 'GROUP' && draft.payment_mode === 'DIRECT');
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
