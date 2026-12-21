import type { PaymentCategory } from '@/types/externalPayments';

export const PAYMENT_ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN'];

export const PAYMENT_CATEGORIES: PaymentCategory[] = [
  'FEST_PASS',
  'ACCOMMODATION',
  'GROUP',
  'CONTINGENT',
  'WORKSHOP',
  'EVENT',
  'SPECIAL_EVENT',
  'MERCHANDISE'
];

export const PAYMENT_CATEGORY_LABELS: Record<PaymentCategory, string> = {
  FEST_PASS: 'Fest passes',
  ACCOMMODATION: 'Accommodation',
  GROUP: 'Group registrations',
  CONTINGENT: 'Contingent registrations',
  WORKSHOP: 'Workshops',
  EVENT: 'Event fees',
  SPECIAL_EVENT: 'Special events',
  MERCHANDISE: 'Merchandise'
};

export const PAYMENT_CATEGORY_HINTS: Record<PaymentCategory, string> = {
  FEST_PASS: 'Website pass checkout (including stay bought with a pass) and legacy fest-pass special events',
  ACCOMMODATION: 'Accommodation-only bookings and legacy accommodation requests',
  GROUP: 'Group form bookings paid by the leader',
  CONTINGENT: 'Contingent form bookings paid by the leader',
  WORKSHOP: 'Workshop registrations',
  EVENT: 'Paid solo and team event registrations',
  SPECIAL_EVENT: 'Paid special events that are not fest passes',
  MERCHANDISE: 'Merchandise orders'
};

export const PAYMENT_LINK_HOSTS = ['pages.razorpay.com', 'rzp.io', 'razorpay.me'];
export const PAYMENT_INSTRUCTIONS_LIMIT = 600;

export const PAYMENT_LINK_LABEL = 'Payment link (optional)';
export const PAYMENT_LINK_HINT = 'Overrides the category link from Payment links settings. Leave empty to use it.';
export const PAYMENT_LINK_PLACEHOLDER = 'https://rzp.io/rzp/your-page';

export const paymentLinkError = (value: string | null | undefined): string | undefined => {
  const raw = (value || '').trim();
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return 'Enter a full https:// address';
  }
  if (url.protocol !== 'https:') return 'The link must start with https://';
  if (url.username || url.password) return 'The link must not contain a username or password';
  if (!PAYMENT_LINK_HOSTS.includes(url.hostname.toLowerCase())) {
    return `Use a Razorpay page on ${PAYMENT_LINK_HOSTS.join(', ')}`;
  }
  return undefined;
};
