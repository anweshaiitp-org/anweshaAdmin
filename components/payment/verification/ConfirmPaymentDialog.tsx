'use client';

import React, { useId, useMemo, useState } from 'react';
import type { AdminExternalPayment, ConfirmExternalPaymentPayload } from '@/types/externalPayments';
import { formatINR } from '@/lib/festFormat';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import { festInput, festLabel, festMuted } from '@/components/fest/styles';
import { PAY_ID_PATTERN } from './verificationUtils';

interface ConfirmPaymentDialogProps {
  payment: AdminExternalPayment;
  dark: boolean;
  busy: boolean;
  onConfirm: (payload: ConfirmExternalPaymentPayload) => void;
  onCancel: () => void;
}

interface ConfirmErrors {
  amount?: string;
  paymentId?: string;
}

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

export default function ConfirmPaymentDialog({ payment, dark, busy, onConfirm, onCancel }: ConfirmPaymentDialogProps) {
  const id = useId();
  const [amount, setAmount] = useState(String(payment.amount));
  const [paymentId, setPaymentId] = useState(payment.external_payment_id || '');
  const muted = festMuted(dark);

  const errors = useMemo<ConfirmErrors>(() => {
    const result: ConfirmErrors = {};
    const amountText = amount.trim();
    const amountValue = Number(amountText);
    if (!AMOUNT_PATTERN.test(amountText) || amountValue <= 0) result.amount = 'Enter the amount you received in rupees';
    else if (amountValue < payment.amount) result.amount = `Less than the ${formatINR(payment.amount)} due. Reject it or collect the difference first.`;
    const idText = paymentId.trim();
    if (!idText) result.paymentId = 'Enter the Razorpay payment ID you verified';
    else if (!PAY_ID_PATTERN.test(idText)) result.paymentId = 'Use the ID exactly as shown on Razorpay, e.g. pay_Abc123XYZ45678';
    return result;
  }, [amount, paymentId, payment.amount]);

  const amountValue = Number(amount.trim());
  const overpaid = !errors.amount && amountValue > payment.amount;
  const idChanged = paymentId.trim() !== (payment.external_payment_id || '');
  const valid = !errors.amount && !errors.paymentId;

  const submit = () => {
    if (!valid || busy) return;
    const payload: ConfirmExternalPaymentPayload = {};
    if (amountValue !== payment.amount) payload.amount_received = amountValue;
    if (idChanged) payload.external_payment_id = paymentId.trim();
    onConfirm(payload);
  };

  return (
    <ConfirmDialog
      open
      dark={dark}
      title="Confirm this payment?"
      confirmLabel="Confirm payment"
      busy={busy}
      confirmDisabled={!valid}
      onConfirm={submit}
      onCancel={onCancel}
      message={
        <>
          Only confirm after you find this payment on the Razorpay dashboard. {payment.payer?.full_name || 'The payer'} is then treated exactly like a
          gateway payment for <strong>{payment.label}</strong>: passes, registrations and emails go out. This cannot be undone.
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label htmlFor={`${id}-amount`} className={`${festLabel} needed`}>Amount received</label>
          <div className="relative">
            <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${muted}`}>₹</span>
            <input aria-required
              id={`${id}-amount`}
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={amount}
              disabled={busy}
              onChange={(event) => setAmount(event.target.value)}
              className={festInput(dark, { invalid: Boolean(errors.amount), icon: true })}
            />
          </div>
          {errors.amount ? (
            <p className="text-xs font-semibold text-rose-500 mt-1">{errors.amount}</p>
          ) : overpaid ? (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mt-1">More than the {formatINR(payment.amount)} due. The extra is recorded but not refunded automatically.</p>
          ) : (
            <p className={`text-xs mt-1 ${muted}`}>Amount due: {formatINR(payment.amount)}</p>
          )}
        </div>
        <div>
          <label htmlFor={`${id}-payment-id`} className={`${festLabel} needed`}>Razorpay payment ID</label>
          <input aria-required
            id={`${id}-payment-id`}
            value={paymentId}
            disabled={busy}
            onChange={(event) => setPaymentId(event.target.value)}
            placeholder="pay_XXXXXXXXXXXXXX"
            autoComplete="off"
            spellCheck={false}
            className={`${festInput(dark, { invalid: Boolean(errors.paymentId) })} font-mono text-xs`}
          />
          {errors.paymentId ? (
            <p className="text-xs font-semibold text-rose-500 mt-1">{errors.paymentId}</p>
          ) : idChanged && payment.external_payment_id ? (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mt-1">Different from the {payment.external_payment_id} the payer submitted.</p>
          ) : (
            <p className={`text-xs mt-1 ${muted}`}>Change it only if the dashboard shows a different ID.</p>
          )}
        </div>
      </div>
    </ConfirmDialog>
  );
}
