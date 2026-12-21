import type { OrderChannel, OrderItemKind, OrderStatus } from '@/types/fest';
import type { PaymentPurpose } from '@/types/payment';

export type PaymentCategory =
  | 'FEST_PASS'
  | 'ACCOMMODATION'
  | 'GROUP'
  | 'CONTINGENT'
  | 'WORKSHOP'
  | 'EVENT'
  | 'SPECIAL_EVENT'
  | 'MERCHANDISE';

export interface PaymentLinkSetting {
  url: string;
  instructions?: string;
}

export type PaymentLinks = Partial<Record<PaymentCategory, PaymentLinkSetting>>;

export interface PaymentRouting {
  links: PaymentLinks;
  updated_at?: string;
  updated_by?: string;
}

export interface PaymentRoutingUpdate {
  links: Record<PaymentCategory, PaymentLinkSetting>;
}

export type ExternalPaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
export type ExternalVerificationStatus = 'AWAITING_PROOF' | 'SUBMITTED' | 'CONFIRMED' | 'REJECTED';
export type ExternalPaymentFilter = ExternalVerificationStatus | 'ALL';

export interface ExternalPayment {
  provider: 'EXTERNAL_LINK';
  payment_id: string;
  domain: PaymentPurpose;
  category: PaymentCategory | null;
  label: string;
  reference_id: string | null;
  team_id: string | null;
  amount: number;
  payment_url: string | null;
  instructions: string | null;
  payment_status: ExternalPaymentStatus;
  verification_status: ExternalVerificationStatus | null;
  external_payment_id: string | null;
  has_screenshot: boolean;
  payer_note: string | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface ExternalPaymentPayer {
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  phone_number: string;
}

export interface AdminExternalPayment extends ExternalPayment {
  user_id: string;
  verified_by: string | null;
  amount_paid: number | null;
  payer: ExternalPaymentPayer | null;
}

export interface ExternalPaymentBookingItem {
  label: string;
  kind: OrderItemKind;
  amount: number;
}

export interface ExternalPaymentBooking {
  order_id: string;
  channel: OrderChannel;
  status: OrderStatus;
  total_amount: number;
  hold_expires_at: string | null;
  items: ExternalPaymentBookingItem[];
}

export interface ExternalPaymentDetail {
  payment: AdminExternalPayment;
  screenshot_url: string | null;
  booking: ExternalPaymentBooking | null;
}

export type ExternalPaymentOutcome =
  | 'PAID'
  | 'ALREADY_PAID'
  | 'REFUND_REQUIRED'
  | 'AMOUNT_MISMATCH'
  | 'NOT_FOUND'
  | 'INVALID_STATE'
  | 'CONFIRMED'
  | 'ALREADY_CONFIRMED'
  | 'SETTLEMENT_FAILED'
  | 'APPLIED';

export interface ConfirmExternalPaymentPayload {
  amount_received?: number;
  external_payment_id?: string;
}

export interface ConfirmExternalPaymentResult {
  payment: AdminExternalPayment;
  outcome: ExternalPaymentOutcome;
}
