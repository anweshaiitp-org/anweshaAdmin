'use client';

import React, { useId, useState } from 'react';
import type { AdminExternalPayment } from '@/types/externalPayments';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import { festInput, festLabel, festMuted } from '@/components/fest/styles';
import { REJECT_REASON_LIMIT } from './verificationUtils';

interface RejectPaymentDialogProps {
  payment: AdminExternalPayment;
  dark: boolean;
  busy: boolean;
  onReject: (reason: string) => void;
  onCancel: () => void;
}

export default function RejectPaymentDialog({ payment, dark, busy, onReject, onCancel }: RejectPaymentDialogProps) {
  const id = useId();
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();
  const tooLong = trimmed.length > REJECT_REASON_LIMIT;
  const valid = trimmed.length > 0 && !tooLong;

  return (
    <ConfirmDialog
      open
      dark={dark}
      tone="danger"
      title="Reject this payment?"
      confirmLabel="Reject payment"
      busy={busy}
      confirmDisabled={!valid}
      onConfirm={() => valid && !busy && onReject(trimmed)}
      onCancel={onCancel}
      message={
        <>
          {payment.payer?.full_name || 'The payer'} is emailed your reason and can submit the details again.
          {payment.domain === 'ORDER' ? ' Their booking is held for another 24 hours.' : ''}
        </>
      }
    >
      <div>
        <label htmlFor={`${id}-reason`} className={`${festLabel} needed`}>Reason (emailed to the payer)</label>
        <textarea aria-required
          id={`${id}-reason`}
          rows={3}
          maxLength={REJECT_REASON_LIMIT}
          value={reason}
          disabled={busy}
          onChange={(event) => setReason(event.target.value)}
          placeholder="e.g. We could not find payment pay_… on Razorpay. Check the ID on your receipt and submit it again."
          className={festInput(dark, { invalid: tooLong })}
        />
        <div className="flex justify-between gap-3 mt-1">
          <p className={`text-xs ${festMuted(dark)}`}>Be specific so the payer knows what to fix.</p>
          <span className={`text-xs tabular-nums ${tooLong ? 'text-rose-500 font-semibold' : festMuted(dark)}`}>
            {trimmed.length}/{REJECT_REASON_LIMIT}
          </span>
        </div>
      </div>
    </ConfirmDialog>
  );
}
