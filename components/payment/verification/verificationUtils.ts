import type {
  AdminExternalPayment,
  ExternalPaymentFilter,
  ExternalPaymentOutcome,
  ExternalVerificationStatus
} from '@/types/externalPayments';
import type { PaymentPurpose } from '@/types/payment';
import type { PillTone } from '@/components/fest/StatusPill';

export const VERIFICATION_VIEWS: ExternalPaymentFilter[] = ['SUBMITTED', 'AWAITING_PROOF', 'REJECTED', 'CONFIRMED', 'ALL'];

export const VIEW_LABELS: Record<ExternalPaymentFilter, string> = {
  SUBMITTED: 'Submitted',
  AWAITING_PROOF: 'Awaiting proof',
  REJECTED: 'Rejected',
  CONFIRMED: 'Confirmed',
  ALL: 'All'
};

export const VERIFICATION_TONES: Record<ExternalVerificationStatus, PillTone> = {
  SUBMITTED: 'amber',
  AWAITING_PROOF: 'sky',
  REJECTED: 'rose',
  CONFIRMED: 'emerald'
};

export const VERIFICATION_HINTS: Record<ExternalVerificationStatus, string> = {
  SUBMITTED: 'The payer submitted a Razorpay payment ID. Check it and confirm or reject.',
  AWAITING_PROOF: 'The payer opened the Razorpay page but has not submitted a payment ID yet.',
  REJECTED: 'Rejected. The payer was emailed the reason and can resubmit.',
  CONFIRMED: 'Confirmed. The booking was completed like a gateway payment.'
};

export const DOMAIN_LABELS: Record<PaymentPurpose, string> = {
  ORDER: 'Fest order',
  SOLO_EVENT: 'Solo event',
  TEAM_EVENT: 'Team event',
  SPECIAL_EVENT: 'Special event',
  FEST_PASS: 'Fest pass',
  ACCOMMODATION: 'Accommodation',
  MERCHANDISE: 'Merchandise'
};

export const PAY_ID_PATTERN = /^pay_[A-Za-z0-9]{10,24}$/;
export const REJECT_REASON_LIMIT = 300;

export const resolveView = (value?: string | string[]): ExternalPaymentFilter => {
  const status = typeof value === 'string' ? value.toUpperCase() : '';
  return VERIFICATION_VIEWS.includes(status as ExternalPaymentFilter) ? (status as ExternalPaymentFilter) : 'SUBMITTED';
};

export const canConfirm = (payment: AdminExternalPayment) => payment.payment_status === 'PENDING';

export const canReject = (payment: AdminExternalPayment) =>
  payment.payment_status === 'PENDING' && payment.verification_status === 'SUBMITTED';

export const isClosed = (payment: AdminExternalPayment) => payment.payment_status === 'FAILED' || payment.payment_status === 'CANCELLED';

export const filterPayments = (payments: AdminExternalPayment[], query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return payments;
  return payments.filter((payment) =>
    [
      payment.payer?.full_name,
      payment.payer?.anwesha_id,
      payment.payer?.email_id,
      payment.payer?.phone_number,
      payment.payment_id,
      payment.external_payment_id,
      payment.reference_id,
      payment.label
    ].some((value) => typeof value === 'string' && value.toLowerCase().includes(needle))
  );
};

export interface OutcomeInfo {
  attention: boolean;
  title: string;
  detail: string;
  link?: { href: string; label: string };
}

const ORDERS_ATTENTION = { href: '/admin/fest/orders?view=attention', label: 'Open orders needing attention' };
const ORDERS_REFUND = { href: '/admin/fest/orders?status=REFUND_REQUIRED', label: 'Open refund-required orders' };
const ACCOMMODATION = { href: '/admin/accommodation', label: 'Open accommodation' };

export const OUTCOME_INFO: Record<ExternalPaymentOutcome, OutcomeInfo> = {
  PAID: {
    attention: false,
    title: 'Payment confirmed',
    detail: 'The booking is paid. Passes, registrations and emails go out exactly as after a gateway payment.'
  },
  ALREADY_PAID: {
    attention: false,
    title: 'Payment confirmed',
    detail: 'The booking was already paid, so nothing else changed.'
  },
  APPLIED: {
    attention: false,
    title: 'Payment confirmed',
    detail: 'The registration is complete and the payer has been notified.'
  },
  CONFIRMED: {
    attention: false,
    title: 'Payment confirmed',
    detail: 'The accommodation request is confirmed.'
  },
  ALREADY_CONFIRMED: {
    attention: false,
    title: 'Payment confirmed',
    detail: 'The accommodation request was already confirmed, so nothing else changed.'
  },
  REFUND_REQUIRED: {
    attention: true,
    title: 'Payment recorded, booking not completed',
    detail: 'The booking could not be completed (it expired, was cancelled or ran out of seats). Check the booking and refund the payer on Razorpay if it cannot be honoured.',
    link: ORDERS_REFUND
  },
  AMOUNT_MISMATCH: {
    attention: true,
    title: 'Payment recorded, amount does not match the booking',
    detail: 'The booking total no longer matches this payment, so it was not completed. Check the order and refund or collect the difference.',
    link: ORDERS_ATTENTION
  },
  NOT_FOUND: {
    attention: true,
    title: 'Payment recorded, booking not found',
    detail: 'The booking for this payment no longer exists. Find the payer’s booking and refund them on Razorpay if needed.',
    link: ORDERS_ATTENTION
  },
  INVALID_STATE: {
    attention: true,
    title: 'Payment recorded, booking could not be completed',
    detail: 'The booking is in a state that cannot be paid. Check the order and refund the payer on Razorpay if needed.',
    link: ORDERS_ATTENTION
  },
  SETTLEMENT_FAILED: {
    attention: true,
    title: 'Payment recorded, accommodation not settled',
    detail: 'The accommodation request could not be settled. Check it under Accommodation and refund the payer if it cannot be honoured.',
    link: ACCOMMODATION
  }
};

export const outcomeInfo = (outcome: string): OutcomeInfo =>
  OUTCOME_INFO[outcome as ExternalPaymentOutcome] || {
    attention: true,
    title: 'Payment recorded',
    detail: `The service reported "${outcome}". Check the booking before telling the payer it is complete.`
  };
