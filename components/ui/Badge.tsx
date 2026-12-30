import React from 'react';

export type Tone = 'neutral' | 'brand' | 'good' | 'wait' | 'bad';

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink-2',
  brand: 'bg-accent-soft text-accent-ink',
  good: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  wait: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  bad: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
};

/** Only the tones that stand for a state. */
const DOTS: Partial<Record<Tone, string>> = { good: 'bg-emerald-500', wait: 'bg-amber-500', bad: 'bg-rose-500' };

const GOOD = ['PAID', 'VERIFIED', 'APPROVED', 'CONFIRMED', 'SUCCESS', 'COMPLETED', 'ACTIVE', 'INSIDE', 'SENT', 'REGISTERED', 'OPEN', 'DONE', 'CONVERTED', 'FORM_CREATED'];
const WAIT = ['PENDING', 'UNPAID', 'REQUESTED', 'UPLOADED', 'SUBMITTED', 'QUEUED', 'PENDING_PAYMENT', 'PAY_LATER', 'PAYMENT_DUE', 'NEW', 'AWAITING_PROOF', 'DRAFT', 'PROCESSING', 'WAITLISTED', 'REVIEWED', 'CONTACTED', 'MEETING_SCHEDULED'];
const BAD = ['FAILED', 'REJECTED', 'CANCELLED', 'REVOKED', 'EXPIRED', 'REFUND_REQUIRED', 'LOCKED'];

export const statusTone = (status?: string | null): Tone => {
  const value = (status || '').toUpperCase();
  if (GOOD.includes(value)) return 'good';
  if (WAIT.includes(value)) return 'wait';
  if (BAD.includes(value) || value.startsWith('CANCELLED')) return 'bad';
  return 'neutral';
};

/** NOT_UPLOADED -> Not uploaded */
export const words = (value?: string | null): string => {
  const text = (value || '').replace(/_/g, ' ').trim().toLowerCase();
  return text ? text[0].toUpperCase() + text.slice(1) : '';
};

export default function Badge({ tone = 'neutral', children, tip }: { tone?: Tone; children: React.ReactNode; tip?: string }) {
  return (
    <span data-tip={tip} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>
      {DOTS[tone] && <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOTS[tone]}`} />}
      {children}
    </span>
  );
}

/** Any status of the backend, in words and in the colour of its meaning. */
export function Status({ value, empty = 'Unknown' }: { value?: string | null; empty?: string }) {
  return <Badge tone={statusTone(value)}>{words(value) || empty}</Badge>;
}

export function IdCardStatus({ value }: { value?: string | null }) {
  const status = (value || '').toUpperCase();
  if (!status || status === 'NOT_UPLOADED' || status === 'NONE') return <Badge>No ID card</Badge>;
  if (status === 'NOT_REQUIRED') return <Badge>ID not needed</Badge>;
  return <Status value={status} />;
}
