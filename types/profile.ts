/** What the backend sends for one person's page. */
export interface FullProfile {
  user_id: string;
  anwesha_id?: string;
  full_name: string;
  email_id: string;
  phone_number?: string;
  college_name?: string;
  gender?: string;
  dob?: string;
  user_type?: string;
  role: string;
  instagram_id?: string;
  is_locked?: boolean;
  is_email_verified?: boolean;
  is_profile_completed?: boolean;
  /** PASSWORD, GOOGLE or both. Missing on old accounts. */
  auth_providers?: string[];
  google_id?: string;
  accommodation_selected?: boolean;
  /** What the person ticked; `accommodation_selected` says whether a stay is booked. */
  accommodation_requested?: boolean;
  has_secret?: boolean;
  has_signature?: boolean;
  /** Sent to Super Admins only. */
  secret?: string | null;
  signature?: string | null;
  profile_photo?: string | null;
  id_card_status?: string;
  id_card_type?: string;
  id_card_number?: string;
  college_id_card?: string | null;
  college_id_number?: string | null;
  aadhar_card?: string | null;
  aadhar_id_number?: string | null;
  mainGate_status?: string;
  mainGate_entryTime?: string;
  mainGate_exitTime?: string;
  festArena_status?: string;
  festArena_entryTime?: string;
  festArena_exitTime?: string;
  ticket_revoked_at?: string;
  time_of_registration?: string;
}

export interface OwnRegistration {
  registration_id?: string;
  event_id: string;
  team_id?: string;
  role?: string;
  payment_status?: string;
  registration_status?: string;
  date_of_registration?: string;
  date_joined?: string;
  has_attended?: boolean;
}
