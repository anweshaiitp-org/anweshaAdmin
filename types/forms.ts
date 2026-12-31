import type { FormType } from '@/types/fest';
import type { Event } from '@/types/events';

export type PaymentMode = 'ATOMPAY' | 'LINK' | 'DIRECT';

export interface CustomFormSummary {
  form_id: string;
  form_type?: FormType;
  title?: string;
  event_id?: string;
  event_name?: string;
  target_college?: string;
  leader_email?: string;
  max_capacity: number;
  current_uses: number;
  total_amount: number;
  is_prepaid: boolean;
  transaction_id?: string;
  allow_pay_later?: boolean;
  allow_accommodation?: boolean;
  payment_link?: string | null;
  is_active: boolean;
  expires_at?: string;
  created_at?: string;
}

export interface CustomFormDetail {
  form_id: string;
  form_type?: FormType;
  event_id?: string;
  created_by: string;
  title?: string;
  description?: string;
  target_college?: string;
  max_capacity: number;
  current_uses: number;
  total_amount: number;
  is_prepaid: boolean;
  linked_payment_id?: string;
  transaction_id?: string;
  leader_email?: string;
  leader_user_id?: string;
  leader_name?: string;
  payment_mode?: PaymentMode;
  prepaid_amount?: number;
  prepaid_used?: number;
  allow_pay_later?: boolean;
  payment_due_at?: string;
  allow_accommodation?: boolean;
  payment_link?: string | null;
  is_active: boolean;
  expires_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FormDetailResponse {
  success: boolean;
  form: CustomFormDetail;
  event?: Event | null;
}

export interface FestFormOptions {
  leader_name?: string;
  payment_mode?: PaymentMode;
  prepaid_amount?: number | null;
  leader_email?: string;
  allow_accommodation?: boolean;
  allow_pay_later?: boolean;
  payment_due_at?: string;
  payment_link?: string | null;
}

export interface CreateFormPayload extends FestFormOptions {
  request_id?: string;
  form_type?: FormType;
  event_id?: string;
  title?: string;
  description?: string;
  target_college?: string;
  max_capacity: number;
  total_amount?: number;
  is_prepaid?: boolean;
  linked_payment_id?: string;
  transaction_id?: string;
  transactionId?: string;
  expires_at?: string;
  is_active?: boolean;
}

export interface UpdateFormPayload extends FestFormOptions {
  title?: string;
  description?: string;
  target_college?: string;
  max_capacity?: number;
  total_amount?: number;
  is_prepaid?: boolean;
  linked_payment_id?: string;
  transaction_id?: string;
  transactionId?: string;
  expires_at?: string;
  is_active?: boolean;
  reset_leader?: boolean;
}

export interface FormRegistration {
  registration_id: string;
  user_id: string;
  anwesha_id: string;
  event_id: string;
  team_name?: string;
  full_name: string;
  email_id: string;
  phone_number: string;
  college_name: string;
  college_id_number?: string;
  dob?: string;
  gender?: string;
  aadhar_id_number?: string;
  college_id_card?: string;
  aadhar_card?: string;
  payment_status: string;
  amount_paid: number;
  registration_status: string;
  source: string;
  form_id?: string;
  date_of_registration: string;
  has_attended?: boolean;
  type: 'solo' | 'team';
  /** The account behind this entry was deleted; the entry stays. */
  account_deleted?: boolean;
}

/** What staff can correct in an entry. */
export interface EntryDetails {
  full_name?: string;
  phone_number?: string;
  gender?: string;
  dob?: string;
  college_name?: string;
  college_id_number?: string;
}

/** One person in a form. `id` is the member ID, or the registration ID in an event form. */
export interface FormEntry extends EntryDetails {
  id: string;
  email_id: string;
  has_account: boolean;
}
