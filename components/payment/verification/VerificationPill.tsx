import React from 'react';
import type { AdminExternalPayment } from '@/types/externalPayments';
import { StatusPill } from '@/components/fest/StatusPill';
import { VERIFICATION_HINTS, VERIFICATION_TONES, VIEW_LABELS, isClosed } from './verificationUtils';

export default function VerificationPill({ payment }: { payment: AdminExternalPayment }) {
  if (isClosed(payment)) {
    return (
      <StatusPill
        tone="gray"
        label={payment.payment_status === 'FAILED' ? 'Failed' : 'Cancelled'}
        title="This payment is closed. The payer has to start again."
      />
    );
  }
  const status = payment.verification_status;
  if (!status) return <StatusPill tone="gray" label="Not started" />;
  return <StatusPill tone={VERIFICATION_TONES[status]} label={VIEW_LABELS[status]} title={VERIFICATION_HINTS[status]} />;
}
