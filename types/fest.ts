import type { RegistrationSource } from '@/types/tickets';
import type { WorkshopMode } from '@/types/workshops';

/** Only one pass is sold: it covers the whole fest. */
export type PassTier = 'THREE_DAY';
export type BedGender = 'MALE' | 'FEMALE';
export type EntitlementStatus = 'ACTIVE' | 'PAYMENT_DUE' | 'CANCELLED' | 'REVOKED';
export type FormType = 'EVENT' | 'GROUP' | 'CONTINGENT';
export type OrderChannel = 'WEBSITE' | 'GROUP' | 'CONTINGENT' | 'WORKSHOP';
export type OrderStatus = 'PENDING_PAYMENT' | 'PAY_LATER' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUND_REQUIRED';
export type OrderItemKind = 'PASS' | 'ACCOMMODATION' | 'EVENT_FEE' | 'WORKSHOP';
export type OrderPaymentMethod = 'ONLINE' | 'OFFLINE' | 'PREPAID' | 'ZERO_AMOUNT';
export type FulfillmentState = 'PENDING' | 'DONE' | 'FAILED';
export type CouponDiscountType = 'PERCENT' | 'FLAT';
export type FormMemberStatus = 'DRAFT' | 'PENDING' | 'REGISTERED' | 'CANCELLED';
export type FestDayNumber = 1 | 2 | 3;

export interface FestDay {
  day: FestDayNumber;
  label: string;
  opens_at: string;
  closes_at: string;
}

export interface FestTestWindow {
  day: FestDayNumber;
  opens_at: string;
  closes_at: string;
}

/** From this many people in one booking, everyone pays this price for the whole ticket. */
export interface GroupPrice {
  min_people: number;
  price: number;
}

export interface FestConfig {
  id: string;
  days: FestDay[];
  pass_price: number;
  accommodation_price: number;
  actual_price?: number;
  group_prices?: GroupPrice[];
  pass_only_actual_price?: number;
  pass_only_group_prices?: GroupPrice[];
  passes_on_sale: boolean;
  accommodation_on_sale: boolean;
  event_day_entry: boolean;
  tickets_on_dashboard?: boolean;
  allow_reentry?: boolean;
  checkout_hold_minutes: number;
  test_window?: FestTestWindow;
  updated_at?: string;
  updated_by?: string;
}

export interface FestConfigUpdate {
  days?: FestDay[];
  pass_price?: number;
  accommodation_price?: number;
  actual_price?: number;
  group_prices?: GroupPrice[];
  pass_only_actual_price?: number;
  pass_only_group_prices?: GroupPrice[];
  passes_on_sale?: boolean;
  accommodation_on_sale?: boolean;
  event_day_entry?: boolean;
  tickets_on_dashboard?: boolean;
  allow_reentry?: boolean;
  checkout_hold_minutes?: number;
  test_window?: FestTestWindow | null;
}

export interface BedAvailability {
  gender: BedGender;
  capacity: number;
  occupied: number;
  available: number;
  rooms: number;
}

export type StatusCounts<S extends string> = Partial<Record<S, number>>;

export interface FestOverview {
  passes: StatusCounts<EntitlementStatus>;
  accommodation: Partial<Record<BedGender, StatusCounts<EntitlementStatus>>>;
  beds: BedAvailability[];
  orders: StatusCounts<OrderStatus>;
  revenue: {
    collected: number;
    online: number;
    offline: number;
  };
}

export interface OrderItem {
  kind: OrderItemKind;
  label: string;
  amount: number;
  member_id?: string;
  pass_tier?: PassTier;
  gender?: BedGender;
  event_id?: string;
  workshop_id?: string;
  workshop_mode?: WorkshopMode;
}

export interface RoomAllocation {
  room_id?: string;
  room_number: string;
  gender: BedGender;
  beneficiary_ids: string[];
}

/** Someone in a group that was bought on the website. */
export interface OrderPerson {
  anwesha_id: string;
  full_name: string;
  email_id: string;
}

export interface FestOrder {
  order_id: string;
  channel: OrderChannel;
  form_id?: string;
  status: OrderStatus;
  items: OrderItem[];
  allocations: RoomAllocation[];
  member_ids: string[];
  people?: OrderPerson[];
  gross_amount: number;
  discount_amount: number;
  total_amount: number;
  coupon_code?: string;
  hold_expires_at?: string;
  payment_method?: OrderPaymentMethod;
  payment_reference?: string;
  paid_at?: string;
  fulfillment_state?: FulfillmentState;
  refund_notes?: string[];
  created_at: string;
  updated_at: string;
}

export interface AdminFestOrder extends FestOrder {
  payer_user_id: string;
  payer_anwesha_id: string;
  payer_email: string;
  marked_paid_by?: string;
  fulfillment_error?: string;
  fulfillment_attempts?: number;
  release_error?: string;
}

export interface FestOrdersPage {
  orders: AdminFestOrder[];
  cursor?: string;
}

export interface FestOrdersQuery {
  status?: OrderStatus;
  form_id?: string;
  limit?: number;
  cursor?: string;
}

export interface FestPayer {
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  phone_number?: string;
}

export interface FestFormMember {
  member_id: string;
  status: FormMemberStatus;
  full_name: string;
  email_id: string;
  phone_number: string;
  gender: string;
  dob: string;
  college_name: string;
  college_id_number: string;
  aadhar_number?: string;
  aadhar_uploaded: boolean;
  college_id_uploaded?: boolean;
  pass_tier?: PassTier;
  accommodation?: boolean;
  order_id?: string;
  user_id?: string;
  anwesha_id?: string;
  created_at: string;
  updated_at: string;
}

export interface FestOrderDetail {
  order: AdminFestOrder;
  payer: FestPayer | null;
  members: FestFormMember[];
}

export type MarkPaidResult = 'PAID' | 'REFUND_REQUIRED' | 'AMOUNT_MISMATCH';

export interface PassEntitlement {
  tier: PassTier;
  label: string;
  valid_days: FestDayNumber[];
  status?: EntitlementStatus;
  order_id?: string;
}

export interface AccommodationEntitlement {
  label: string;
  status?: EntitlementStatus;
  room_number?: string;
  gender?: BedGender;
  order_id?: string;
}

export interface EntitlementView {
  user_id: string;
  anwesha_id: string;
  source: OrderChannel | RegistrationSource;
  form_id?: string;
  pass: PassEntitlement | null;
  accommodation: AccommodationEntitlement | null;
  updated_at?: string;
}

export interface FestUserSummary {
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  college_name?: string;
}

/** One person who holds a pass or a stay now. */
export interface FestPerson {
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  phone_number: string;
  college_name: string;
  gender: string | null;
  id_card_status: string | null;
  source: OrderChannel | RegistrationSource | null;
  form_id: string | null;
  pass_status: EntitlementStatus | null;
  accommodation_status: EntitlementStatus | null;
  room_number: string | null;
  room_address: string | null;
  registered_at: string | null;
}

export interface FestPeople {
  people: FestPerson[];
  /** The days that the pass covers. */
  fest_days: { day: number; opens_at: string }[];
  counts: { total: number; passes: number; accommodation: number };
}

export interface EntitlementLookup {
  entitlement: EntitlementView | null;
  user: FestUserSummary | null;
}

export interface AdminFestFormMember extends FestFormMember {
  is_leader?: boolean;
  /** The account was deleted; the entry stays. */
  account_deleted?: boolean;
  entitlement: EntitlementView | null;
}

export interface AdminFestForm {
  form_id: string;
  form_type?: FormType;
  title?: string;
  description?: string;
  target_college?: string;
  event_id?: string;
  event_fee_per_member: number;
  max_capacity: number;
  current_uses: number;
  is_open: boolean;
  is_prepaid: boolean;
  allow_pay_later: boolean;
  payment_due_at?: string;
  allow_accommodation: boolean;
  expires_at?: string;
  leader_email?: string;
  transaction_id?: string;
  created_at?: string;
}

export interface FestSoloRegistration {
  event_id: string;
  user_id: string;
  anwesha_id: string;
  status: string;
}

export interface FestTeamRegistration {
  team_id: string;
  event_id: string;
  team_name: string;
  size: number;
  /** Missing for the team of a group form. */
  leader_anwesha_id?: string;
}

export interface AdminFestFormDetail {
  form: AdminFestForm;
  members: AdminFestFormMember[];
  orders: AdminFestOrder[];
  amounts_by_status: StatusCounts<OrderStatus>;
  registrations: {
    solo: FestSoloRegistration[];
    teams: FestTeamRegistration[];
  };
}

export interface Coupon {
  code: string;
  form_id?: string;
  description?: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  max_discount?: number;
  max_uses: number;
  used_count: number;
  valid_from?: string;
  valid_until?: string;
  allowed_email_domain?: string;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CouponPayload {
  code?: string;
  form_id?: string;
  discount_type?: CouponDiscountType;
  discount_value?: number;
  max_discount?: number | null;
  max_uses?: number;
  valid_from?: string | null;
  valid_until?: string | null;
  allowed_email_domain?: string;
  description?: string;
  is_active?: boolean;
}

export type TeamRequestType = Extract<FormType, 'GROUP' | 'CONTINGENT'>;
export type TeamRequestStatus = 'NEW' | 'CONTACTED' | 'FORM_CREATED' | 'REJECTED';

export interface TeamRequest {
  request_id: string;
  request_type: TeamRequestType;
  college_name: string;
  city?: string;
  leader_name: string;
  leader_email: string;
  leader_phone: string;
  expected_members: number;
  event_id?: string;
  event_name?: string;
  needs_accommodation: boolean;
  message?: string;
  status: TeamRequestStatus;
  form_id?: string;
  admin_note?: string;
  handled_by?: string;
  created_at: string;
  updated_at: string;
}

export interface TeamRequestUpdate {
  status?: TeamRequestStatus;
  admin_note?: string | null;
  form_id?: string | null;
}
