export type PaymentStatus = 'paid' | 'unpaid' | string;


export interface SoloParticipant {
  registration_id: string;
  user_id: string;
  anwesha_id: string;

  full_name: string;
  email_id: string;
  collage_name: string;
  phone_number: string;

  id_card_status?: string;
  payment_status: PaymentStatus;
  registration_status: string;
  has_attended: boolean;
  exited_at?: string;

  date_of_registration?: string;
}

export interface SoloRegistrationResponse {
  success: boolean;
  event_name: string;
  registration_type: 'solo';

  page: number;
  limit: number;

  total_registrations: number;
  total_pages: number;

  data: SoloParticipant[];
}


export interface TeamMember {
  registration_id: string;
  user_id?: string;
  anwesha_id: string;

  full_name: string;
  email_id: string;
  phone_number: string;

  id_card_status?: string;
  role: string;
  has_attended: boolean;
  exited_at?: string;
}


export interface TeamRegistration {
  team_id: string;
  team_name: string;

  leader_user_id: string;
  leader_anwesha_id: string;

  payment_status: PaymentStatus;
  registration_status: string;

  date_of_registration?: string;

  member_count: number;
  members: TeamMember[];
}

export interface TeamRegistrationResponse {
  success: boolean;
  event_name: string;
  registration_type: 'team';

  page: number;
  limit: number;

  total_registrations: number;
  total_pages: number;

  data: TeamRegistration[];
}


export type RegistrationResponse =
  | SoloRegistrationResponse
  | TeamRegistrationResponse;


export interface GlobalRegistrationItem {
  registration_type: 'solo' | 'team';

  event_id: string;
  event_name: string;
  is_special?: boolean;
  special_event_type?: string;

  registration_id?: string;
  user_id?: string;
  anwesha_id?: string;
  full_name?: string;
  id_card_status?: string;

  team_id?: string;
  team_name?: string;
  leader_anwesha_id?: string;
  member_count?: number;

  payment_status: PaymentStatus;
  date_of_registration?: string;
}

export interface GlobalRegistrationsResponse {
  success: boolean;

  page: number;
  limit: number;

  total_registrations: number;
  total_pages: number;

  data: GlobalRegistrationItem[];
}



export interface EventWiseStat {
  event_id: string;
  event_name: string;

  type: 'solo' | 'team';

  fee: number;

  total_registrations: number;
  paid: number;
  unpaid: number;

  revenue: number;

  is_active: boolean;
  is_special?: boolean;
  special_event_type?: string;
}

export interface GlobalStats {
  total_registrations: number;

  paid: number;
  unpaid: number;

  revenue: number;

  solo_event_count: number;
  team_event_count: number;
  special_event_count?: number;
  special_event_registrations?: number;
  special_event_revenue?: number;

  zero_reg_events: string[];
}

export interface DashboardStatsResponse {
  success: boolean;

  global_stats: GlobalStats;

  event_wise_stats: EventWiseStat[];
}

export interface SoloRegistrationRow {
  registration_id: string;
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  collage_name: string;
  phone_number: string;
  payment_status: PaymentStatus;
  registration_status: string;
  has_attended: boolean;
  exited_at?: string;
  date_of_registration: string;
}

export interface EventRegistrationsResponse {
  success: boolean;
  event_name: string;
  registration_type: 'solo' | 'team';
  page: number;
  limit: number;
  total_registrations: number;
  total_pages: number;
  data: SoloRegistrationRow[] | Record<string, unknown>[]; // teams have their own shape
}

export interface TeamDetailsResponse {
  success: boolean;
  team: {
    team_id: string;
    team_name: string;
    event_id: string;
    event_name?: string;

    leader_user_id?: string;
    leader_anwesha_id?: string;

    payment_status: string;
    registration_status: string;

    date_of_registration?: string;

    member_count: number;

    members: {
      registration_id: string;
      anwesha_id: string;
      full_name: string;
      email_id: string;
      phone_number: string;
      role: string;
      has_attended: boolean;
      exited_at?: string;
    }[];
  };
}

/** One person of an export. `from` holds the ids of the sources this person is in. */
export interface ExportPerson {
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  phone_number: string;
  /** Only the last 4 digits. */
  aadhar_id_number: string;
  college_name: string;
  accomadation_selected: boolean;
  has_college_id: boolean;
  from: string[];
}

/** One chosen event, or the fest registrations (`FEST`), with the days (YYYY-MM-DD) it runs on. */
export interface ExportSource {
  id: string;
  name: string;
  dates: string[];
}

export interface ExportPeopleResponse {
  success: boolean;
  total_count: number;
  fest_days: { day: number; label: string; date: string }[];
  sources: ExportSource[];
  data: ExportPerson[];
}

export interface ExitPass {
  event_id: string;
  event_name: string;
  name: string;
  anwesha_id: string;
  phone_number: string;
  email_id: string;
  id_card_type: string | null;
  id_card_number: string;
  entered_at: string | null;
  exited_at: string;
}

export interface ExitAttendeeResponse {
  success: boolean;
  already_exited?: boolean;
  message: string;
  exit?: ExitPass;
}

export interface ExitAllSummary {
  confirmed: number;
  already_exited: number;
  inside: number;
  not_inside: number;
  exited: number;
  failed: number;
}

export interface ExitAllResponse {
  success: boolean;
  dry_run: boolean;
  event_id: string;
  event_name: string;
  summary: ExitAllSummary;
}

export interface AdminEditRegistrationPayload {
  type: 'solo' | 'team' | 'team_member';
  event_id?: string;
  user_id?: string;
  anwesha_id?: string;
  team_id?: string;
  team_name?: string;
  payment_status?: string;
  registration_status?: string;
  amount_paid?: number;
  payment_id?: string;
  has_attended?: boolean;
  leader_anwesha_id?: string;
  role?: string;
}

export interface AdminDeleteRegistrationPayload {
  type: 'solo' | 'team' | 'team_member';
  event_id?: string;
  user_id?: string;
  anwesha_id?: string;
  team_id?: string;
}