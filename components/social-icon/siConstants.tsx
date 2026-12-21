import React from 'react';
import { StatusPill, type PillTone } from '@/components/fest/StatusPill';
import type { CASponsorLeadStatus, CAStatus, CASubmissionStatus } from '@/types/ca';
import type { SIPointsConfig } from '@/types/socialIcon';

export const PLATFORM_LABELS: Record<string, string> = {
  INSTAGRAM_STORY: 'Instagram Story',
  INSTAGRAM_REEL: 'Instagram Reel',
  LINKEDIN_POST: 'LinkedIn Post',
  WHATSAPP_PROMOTION: 'WhatsApp',
  FACEBOOK_PROMOTION: 'Facebook',
  YOUTUBE_PROMOTION: 'YouTube'
};

export const OFFLINE_LABELS: Record<string, string> = {
  POSTERS: 'Posters',
  STANDEES: 'Standees',
  NOTICE_BOARD_PROMOTIONS: 'Notice board',
  CLASSROOM_ANNOUNCEMENTS: 'Classroom announcement',
  WORKSHOP_PROMOTIONS: 'Workshop promotion'
};

export const SPONSOR_STATUSES: CASponsorLeadStatus[] = ['SUBMITTED', 'REVIEWED', 'MEETING_SCHEDULED', 'CONVERTED', 'REJECTED'];

export const SPONSOR_LABELS: Record<CASponsorLeadStatus, string> = {
  SUBMITTED: 'Submitted',
  REVIEWED: 'Reviewed',
  MEETING_SCHEDULED: 'Meeting scheduled',
  CONVERTED: 'Converted',
  REJECTED: 'Rejected'
};

// Same formula as calculateSocialIconEngagement in the backend, using the live points config.
export const engagementPoints = (cfg: SIPointsConfig, v: number, l: number, c: number, sh: number, sa: number) => {
  const s = cfg.social;
  const score = Math.min(v, s.view_cap) * s.view_points + l * s.like + c * s.comment + sh * s.share + sa * s.save;
  return { score: Number(score.toFixed(2)), points: Math.max(Math.round(score), s.min_points) };
};

const STATUS_TONES: Record<string, PillTone> = {
  PENDING: 'amber',
  APPROVED: 'emerald',
  REJECTED: 'rose',
  SUBMITTED: 'amber',
  REVIEWED: 'sky',
  MEETING_SCHEDULED: 'violet',
  CONVERTED: 'emerald'
};

export const SIStatusPill = ({ status }: { status: CAStatus | CASubmissionStatus | CASponsorLeadStatus }) => (
  <StatusPill
    tone={STATUS_TONES[status] || 'gray'}
    label={(SPONSOR_LABELS as Record<string, string>)[status] || status.charAt(0) + status.slice(1).toLowerCase()}
  />
);

export const formatDate = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const matches = (needle: string, ...haystack: Array<string | null | undefined>) => {
  const q = needle.trim().toLowerCase();
  if (!q) return true;
  return haystack.some((h) => (h || '').toLowerCase().includes(q));
};
