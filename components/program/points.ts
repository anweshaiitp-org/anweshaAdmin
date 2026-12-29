import type { SIPointsConfig } from '@/types/socialIcon';

export type PointsRules = Pick<SIPointsConfig, 'social' | 'offline' | 'sponsor'>;

/** Fixed in the backend for Campus Ambassadors: reviewSocial.ts and reviewSponsor.ts of campus-ambassador-service. */
export const CA_RULES: PointsRules = {
  social: { view_points: 0.05, view_cap: 1000, like: 1, comment: 2, share: 5, save: 3, min_points: 5 },
  offline: { default_points: 50, max_points: 500 },
  sponsor: { SUBMITTED: 20, REVIEWED: 50, MEETING_SCHEDULED: 100, CONVERTED: 600, REJECTED: 0 },
};

export const SPONSOR_STEPS = ['SUBMITTED', 'REVIEWED', 'MEETING_SCHEDULED', 'CONVERTED', 'REJECTED'] as const;

/** The same formula as the backend, for a preview before the decision. */
export const socialPoints = ({ social }: PointsRules, [views, likes, comments, shares, saves]: number[]) =>
  Math.max(Math.round(Math.min(views, social.view_cap) * social.view_points + likes * social.like + comments * social.comment + shares * social.share + saves * social.save), social.min_points);
