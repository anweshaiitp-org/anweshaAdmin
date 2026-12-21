import type {
  CampusAmbassador,
  CAOfflineSubmission,
  CALeaderboardRow,
  CALeaderboardType,
  CASocialSubmission,
  CASponsorLead,
  CASponsorLeadStatus,
  CAStatus,
  OfflineReviewPayload,
  SocialReviewPayload
} from '@/types/ca';

const BASE = '/api/admin/ca';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: 'no-store', ...init });
  let data: { success?: boolean; message?: string } & Partial<T> = {};
  try {
    data = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data as T;
}

const post = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export async function fetchApplications(status: CAStatus | 'ALL'): Promise<CampusAmbassador[]> {
  const res = await request<{ data: CampusAmbassador[] }>(`/admin/applications?status=${status}`);
  return res.data || [];
}

export const approveApplication = (userId: string) =>
  post<{ message: string; referral_code: string }>('/admin/approve', { user_id: userId });

export const rejectApplication = (userId: string) => post<{ message: string }>('/admin/reject', { user_id: userId });

export async function fetchSocialSubmissions(status: string): Promise<CASocialSubmission[]> {
  const res = await request<{ data: CASocialSubmission[] }>(`/admin/submissions?type=social&status=${status}`);
  return res.data || [];
}

export async function fetchOfflineSubmissions(status: string): Promise<CAOfflineSubmission[]> {
  const res = await request<{ data: CAOfflineSubmission[] }>(`/admin/submissions?type=offline&status=${status}`);
  return res.data || [];
}

export async function fetchSponsorLeads(status: string): Promise<CASponsorLead[]> {
  const res = await request<{ data: CASponsorLead[] }>(`/admin/submissions?type=sponsor&status=${status}`);
  return res.data || [];
}

export const reviewSocial = (payload: SocialReviewPayload) =>
  post<{ message: string; data?: { points_awarded: number; engagement_score: number } }>('/admin/review/social', payload);

export const reviewOffline = (payload: OfflineReviewPayload) =>
  post<{ message: string; data?: { points_awarded: number } }>('/admin/review/offline', payload);

export const reviewSponsor = (leadId: string, status: CASponsorLeadStatus) =>
  post<{ message: string }>('/admin/review/sponsor', { lead_id: leadId, status });

export async function fetchLeaderboard(type: CALeaderboardType): Promise<CALeaderboardRow[]> {
  const res = await request<{ leaderboard: CALeaderboardRow[] }>(`/leaderboard?type=${type}`);
  return res.leaderboard || [];
}
