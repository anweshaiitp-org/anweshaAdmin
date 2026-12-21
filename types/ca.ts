export type CAStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type CASubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type CASponsorLeadStatus = 'SUBMITTED' | 'REVIEWED' | 'MEETING_SCHEDULED' | 'CONVERTED' | 'REJECTED';
export type CASubmissionType = 'social' | 'offline' | 'sponsor';

export interface CAUserDetails {
  full_name?: string;
  email_id?: string;
  phone_number?: string;
  anwesha_id?: string;
  collage_name?: string;
  gender?: string;
}

export interface CampusAmbassador {
  user_id: string;
  referral_code?: string;
  status: CAStatus;
  college_name: string;
  state: string;
  total_points: number;
  points_referrals: number;
  points_events: number;
  points_paid: number;
  points_social: number;
  points_offline: number;
  points_sponsorship: number;
  points_milestones: number;
  referral_count: number;
  event_registration_count: number;
  paid_registration_count: number;
  social_media_count: number;
  sponsorship_lead_count: number;
  milestones_achieved: string[];
  created_at: string;
  updated_at: string;
  user_details?: CAUserDetails | null;
}

export interface CAAmbassadorRef {
  full_name: string | null;
  email_id: string | null;
  anwesha_id: string | null;
  college_name: string | null;
  referral_code: string | null;
}

interface CASubmissionBase {
  user_id: string;
  points_awarded: number;
  created_at: string;
  updated_at: string;
  ambassador?: CAAmbassadorRef | null;
}

export interface CASocialSubmission extends CASubmissionBase {
  submission_id: string;
  platform: string;
  proof_url: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  engagement_score: number;
  status: CASubmissionStatus;
}

export interface CAOfflineSubmission extends CASubmissionBase {
  submission_id: string;
  activity_type: string;
  proof_url: string;
  status: CASubmissionStatus;
}

export interface CASponsorLead extends CASubmissionBase {
  lead_id: string;
  sponsor_name: string;
  contact_person: string;
  contact_email: string;
  contact_phone: string;
  status: CASponsorLeadStatus;
}

export interface CALeaderboardRow {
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

export type CALeaderboardType = 'global' | 'college' | 'state';

export interface SocialReviewPayload {
  submission_id: string;
  status: 'APPROVED' | 'REJECTED';
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
}

export interface OfflineReviewPayload {
  submission_id: string;
  status: 'APPROVED' | 'REJECTED';
  points_awarded?: number;
}
