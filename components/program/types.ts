export interface ProgramMember {
  user_id: string;
  status: string;
  college_name: string;
  state?: string;
  referral_code?: string;
  created_at?: string;
  total_points?: number;
  referral_count?: number;
  event_registration_count?: number;
  paid_registration_count?: number;
  points_referrals?: number;
  points_events?: number;
  points_paid?: number;
  points_social?: number;
  points_offline?: number;
  points_sponsorship?: number;
  points_milestones?: number;
  user_details?: { full_name?: string; email_id?: string; phone_number?: string; anwesha_id?: string } | null;
}

export interface ProgramRow {
  rank: number;
  user_id?: string;
  name?: string;
  college_name?: string;
  state?: string;
  points: number;
  referrals?: number;
  events?: number;
  paid_registrations?: number;
  social_impact?: number;
  sponsorship_leads?: number;
  ambassadors_count?: number;
}

export type Queue = 'social' | 'offline' | 'sponsor';
export type ReviewStatus = 'APPROVED' | 'REJECTED';

/** A post, a proof of offline work or a sponsor lead, as one of the three lists sends it. */
export interface Submission {
  submission_id?: string;
  lead_id?: string;
  status: string;
  points_awarded: number;
  created_at: string;
  ambassador?: { full_name: string | null; email_id: string | null; college_name: string | null; referral_code: string | null } | null;
  platform?: string;
  activity_type?: string;
  proof_url?: string;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  sponsor_name?: string;
  contact_person?: string;
  contact_email?: string;
  contact_phone?: string;
}

/** What differs between Campus Ambassadors and Social Icons. */
export interface Program {
  prefix: 'ca' | 'si';
  many: string;
  approve: (userId: string) => Promise<{ referral_code?: string }>;
  reject: (userId: string) => Promise<unknown>;
  submissions: (type: Queue, status: string) => Promise<Submission[]>;
  reviewSocial: (review: { submission_id: string; status: ReviewStatus; views?: number; likes?: number; comments?: number; shares?: number; saves?: number }) => Promise<unknown>;
  reviewOffline: (review: { submission_id: string; status: ReviewStatus; points_awarded?: number }) => Promise<unknown>;
  reviewSponsor: (leadId: string, status: string) => Promise<unknown>;
  leaderboard: (type: 'global' | 'college' | 'state') => Promise<ProgramRow[]>;
}
