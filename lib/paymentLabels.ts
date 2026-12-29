import type { PaymentPurpose } from '@/types/payment';

export const PAYMENT_PURPOSES: { value: PaymentPurpose; label: string }[] = [
  { value: 'ORDER', label: 'Pass and stay orders' },
  { value: 'SPECIAL_EVENT', label: 'Special events' },
  { value: 'FEST_PASS', label: 'Fest passes' },
  { value: 'SOLO_EVENT', label: 'Single events' },
  { value: 'TEAM_EVENT', label: 'Team events' },
  { value: 'ACCOMMODATION', label: 'Accommodation' },
  { value: 'MERCHANDISE', label: 'Merchandise' },
];
export const purposeName = (value?: string | null) =>
  PAYMENT_PURPOSES.find((item) => item.value === value)?.label || (value || 'Unknown').replace(/_/g, ' ').toLowerCase();
