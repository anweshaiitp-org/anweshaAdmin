// Anwesha Social Icon. Same record shapes as the Campus Ambassador program, but separate data and API.
export type {
  CampusAmbassador as SocialIcon,
  CAStatus as SIStatus,
  CASocialSubmission as SISocialSubmission,
  CAOfflineSubmission as SIOfflineSubmission,
  CASponsorLead as SISponsorLead,
  CASponsorLeadStatus as SISponsorLeadStatus,
  CASubmissionType as SISubmissionType,
  CALeaderboardRow as SILeaderboardRow,
  CALeaderboardType as SILeaderboardType,
  SocialReviewPayload as SISocialReviewPayload,
  OfflineReviewPayload as SIOfflineReviewPayload
} from './ca';

import type { CASponsorLeadStatus } from './ca';

export type SIRewardTierName = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface SIPointsConfig {
  referral_signup: number;
  event_registration: number;
  paid_registration: number;
  social: { view_points: number; view_cap: number; like: number; comment: number; share: number; save: number; min_points: number };
  offline: { default_points: number; max_points: number };
  sponsor: Record<CASponsorLeadStatus, number>;
  milestones: { threshold: number; name: string; points: number }[];
  reward_tiers: { tier: SIRewardTierName; threshold: number; perks: string[] }[];
  updated_at?: string;
  updated_by?: string;
}
