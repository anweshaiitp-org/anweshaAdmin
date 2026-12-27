import type {
  AccommodationVariant,
  BedGender,
  CouponDiscountType,
  EntitlementStatus,
  FestDayNumber,
  FormMemberStatus,
  FormType,
  FulfillmentState,
  OrderChannel,
  OrderPaymentMethod,
  OrderStatus,
  PassTier,
  TeamRequestStatus,
  TeamRequestType
} from '@/types/fest';
import type { RegistrationSource } from '@/types/tickets';

export const FEST_ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN'];
export const FEST_VIEW_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ACCOMMODATION_ADMIN'];

export const PASS_TIERS: PassTier[] = ['ONE_DAY', 'TWO_DAY', 'THREE_DAY'];
export const ACCOMMODATION_VARIANTS: AccommodationVariant[] = ['BASIC', 'PRO'];
export const BED_GENDERS: BedGender[] = ['MALE', 'FEMALE'];
export const FEST_DAYS: FestDayNumber[] = [1, 2, 3];
export const FORM_TYPES: FormType[] = ['EVENT', 'GROUP', 'CONTINGENT'];
export const ORDER_STATUSES: OrderStatus[] = ['PENDING_PAYMENT', 'PAY_LATER', 'PAID', 'REFUND_REQUIRED', 'EXPIRED', 'CANCELLED'];
export const MEMBER_STATUSES: FormMemberStatus[] = ['DRAFT', 'PENDING', 'REGISTERED', 'CANCELLED'];
export const ENTITLEMENT_STATUSES: EntitlementStatus[] = ['ACTIVE', 'PAYMENT_DUE', 'CANCELLED', 'REVOKED'];

export const PASS_TIER_LABELS: Record<PassTier, string> = {
  ONE_DAY: '1-Day Pass',
  TWO_DAY: '2-Day Pass',
  THREE_DAY: '3-Day Pass'
};

export const PASS_TIER_DAYS: Record<PassTier, FestDayNumber[]> = {
  ONE_DAY: [3],
  TWO_DAY: [2, 3],
  THREE_DAY: [1, 2, 3]
};

export const PASS_TIER_HINTS: Record<PassTier, string> = {
  ONE_DAY: 'Day 3 only (main pronite)',
  TWO_DAY: 'Day 2 + Day 3',
  THREE_DAY: 'All three days'
};

export const ACCOMMODATION_LABELS: Record<AccommodationVariant, string> = {
  BASIC: 'Basic',
  PRO: 'Pro'
};

export const ACCOMMODATION_HINTS: Record<AccommodationVariant, string> = {
  BASIC: 'Shared common hall, gender-wise',
  PRO: 'Two-bed room'
};

export const GENDER_LABELS: Record<BedGender, string> = {
  MALE: 'Male',
  FEMALE: 'Female'
};

export const FORM_TYPE_LABELS: Record<FormType, string> = {
  EVENT: 'Event',
  GROUP: 'Group',
  CONTINGENT: 'Contingent'
};

export const FORM_TYPE_HINTS: Record<FormType, string> = {
  EVENT: 'Single-person registration for one event (existing flow).',
  GROUP: 'A leader registers members for one event. Every member pays the event fee plus a fest pass.',
  CONTINGENT: 'College contingent. The leader registers members, picks passes and beds, and enters them into any events for free.'
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pending payment',
  PAY_LATER: 'Pay later',
  PAID: 'Paid',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  REFUND_REQUIRED: 'Refund required'
};

export const MEMBER_STATUS_LABELS: Record<FormMemberStatus, string> = {
  DRAFT: 'Draft',
  PENDING: 'In checkout',
  REGISTERED: 'Registered',
  CANCELLED: 'Cancelled'
};

export const ENTITLEMENT_STATUS_LABELS: Record<EntitlementStatus, string> = {
  ACTIVE: 'Active',
  PAYMENT_DUE: 'Payment due',
  CANCELLED: 'Cancelled',
  REVOKED: 'Revoked'
};

export const FULFILLMENT_LABELS: Record<FulfillmentState, string> = {
  PENDING: 'Processing',
  DONE: 'Fulfilled',
  FAILED: 'Failed'
};

export const PAYMENT_METHOD_LABELS: Record<OrderPaymentMethod, string> = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  PREPAID: 'Prepaid',
  ZERO_AMOUNT: 'Free'
};

export const CHANNEL_LABELS: Record<OrderChannel | RegistrationSource, string> = {
  WEBSITE: 'Website',
  GROUP: 'Group',
  CONTINGENT: 'Contingent',
  WORKSHOP: 'Workshop',
  ONSPOT: 'Manual entry',
  CUSTOM_FORM: 'Form',
  GUEST: 'Guest checkout'
};

export const DISCOUNT_TYPE_LABELS: Record<CouponDiscountType, string> = {
  PERCENT: 'Percentage',
  FLAT: 'Flat amount'
};

export const CANCELLABLE_STATUSES: OrderStatus[] = ['PENDING_PAYMENT', 'PAY_LATER'];
export const MARK_PAID_STATUSES: OrderStatus[] = ['PENDING_PAYMENT', 'PAY_LATER', 'EXPIRED', 'CANCELLED'];
export const RETRYABLE_STATUSES: OrderStatus[] = ['PAID', 'PAY_LATER', 'CANCELLED'];

export const TEAM_REQUEST_TYPES: TeamRequestType[] = ['CONTINGENT', 'GROUP'];
export const TEAM_REQUEST_STATUSES: TeamRequestStatus[] = ['NEW', 'CONTACTED', 'FORM_CREATED', 'REJECTED'];

export const TEAM_REQUEST_STATUS_LABELS: Record<TeamRequestStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  FORM_CREATED: 'Form created',
  REJECTED: 'Rejected'
};
