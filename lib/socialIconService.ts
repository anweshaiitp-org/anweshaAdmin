import type {
  SocialIcon,
  SIOfflineSubmission,
  SILeaderboardRow,
  SILeaderboardType,
  SIPointsConfig,
  SISocialSubmission,
  SISponsorLead,
  SISponsorLeadStatus,
  SIStatus,
  SIOfflineReviewPayload,
  SISocialReviewPayload
} from '@/types/socialIcon';

const BASE = '/api/admin/social-icon';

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

export async function fetchApplications(status: SIStatus | 'ALL'): Promise<SocialIcon[]> {
  const res = await request<{ data: SocialIcon[] }>(`/admin/applications?status=${status}`);
  return res.data || [];
}

export const approveApplication = (userId: string) =>
  post<{ message: string; referral_code: string }>('/admin/approve', { user_id: userId });

export const rejectApplication = (userId: string) => post<{ message: string }>('/admin/reject', { user_id: userId });

export async function fetchSocialSubmissions(status: string): Promise<SISocialSubmission[]> {
  const res = await request<{ data: SISocialSubmission[] }>(`/admin/submissions?type=social&status=${status}`);
  return res.data || [];
}

export async function fetchOfflineSubmissions(status: string): Promise<SIOfflineSubmission[]> {
  const res = await request<{ data: SIOfflineSubmission[] }>(`/admin/submissions?type=offline&status=${status}`);
  return res.data || [];
}

export async function fetchSponsorLeads(status: string): Promise<SISponsorLead[]> {
  const res = await request<{ data: SISponsorLead[] }>(`/admin/submissions?type=sponsor&status=${status}`);
  return res.data || [];
}

export const reviewSocial = (payload: SISocialReviewPayload) =>
  post<{ message: string; data?: { points_awarded: number; engagement_score: number } }>('/admin/review/social', payload);

export const reviewOffline = (payload: SIOfflineReviewPayload) =>
  post<{ message: string; data?: { points_awarded: number } }>('/admin/review/offline', payload);

export const reviewSponsor = (leadId: string, status: SISponsorLeadStatus) =>
  post<{ message: string }>('/admin/review/sponsor', { lead_id: leadId, status });

export async function fetchLeaderboard(type: SILeaderboardType): Promise<SILeaderboardRow[]> {
  const res = await request<{ leaderboard: SILeaderboardRow[] }>(`/leaderboard?type=${type}`);
  return res.leaderboard || [];
}

export async function fetchPointsConfig(): Promise<SIPointsConfig> {
  const res = await request<{ data: SIPointsConfig }>('/admin/config');
  return res.data;
}

export const savePointsConfig = (config: SIPointsConfig) =>
  request<{ message: string; data: SIPointsConfig }>('/admin/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
