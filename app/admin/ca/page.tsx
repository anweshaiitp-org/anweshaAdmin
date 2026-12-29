'use client';

import { approveApplication, fetchApplications, fetchLeaderboard, fetchOfflineSubmissions, fetchSocialSubmissions, fetchSponsorLeads, rejectApplication, reviewOffline, reviewSocial, reviewSponsor } from '@/lib/caService';
import ProgramPage from '@/components/program/ProgramPage';
import { CA_RULES } from '@/components/program/points';
import type { Program } from '@/components/program/types';
import type { CASponsorLeadStatus } from '@/types/ca';

const PROGRAM: Program = {
  prefix: 'ca', many: 'ambassadors', approve: approveApplication, reject: rejectApplication, leaderboard: fetchLeaderboard,
  submissions: (type, status) => (type === 'social' ? fetchSocialSubmissions(status) : type === 'offline' ? fetchOfflineSubmissions(status) : fetchSponsorLeads(status)),
  reviewSocial, reviewOffline, reviewSponsor: (id, status) => reviewSponsor(id, status as CASponsorLeadStatus),
};
const loadMembers = () => fetchApplications('ALL');

export default function CampusAmbassadorsPage() {
  return <ProgramPage title="Campus Ambassadors" program={PROGRAM} loadMembers={loadMembers} rules={CA_RULES} />;
}
