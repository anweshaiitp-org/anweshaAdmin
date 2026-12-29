'use client';

import { useAccess } from '@/context/AccessContext';
import { useCaResource } from '@/hooks/useCaResource';
import { approveApplication, fetchApplications, fetchLeaderboard, fetchOfflineSubmissions, fetchPointsConfig, fetchSocialSubmissions, fetchSponsorLeads, rejectApplication, reviewOffline, reviewSocial, reviewSponsor } from '@/lib/socialIconService';
import PointsSettings from '@/components/program/PointsSettings';
import ProgramPage from '@/components/program/ProgramPage';
import type { Program } from '@/components/program/types';
import type { SIPointsConfig, SISponsorLeadStatus } from '@/types/socialIcon';

const PROGRAM: Program = {
  prefix: 'si', many: 'Social Icons', approve: approveApplication, reject: rejectApplication, leaderboard: fetchLeaderboard,
  submissions: (type, status) => (type === 'social' ? fetchSocialSubmissions(status) : type === 'offline' ? fetchOfflineSubmissions(status) : fetchSponsorLeads(status)),
  reviewSocial, reviewOffline, reviewSponsor: (id, status) => reviewSponsor(id, status as SISponsorLeadStatus),
};
const loadMembers = () => fetchApplications('ALL');
const RULES_ACCESS = ['si:config:write', 'si:applications:read'];

export default function SocialIconsPage() {
  const { can } = useAccess();
  const mayRead = can(RULES_ACCESS);
  const { data: config, loading, error, reload } = useCaResource<SIPointsConfig | null>(`si-config-${mayRead}`, async () => (mayRead ? fetchPointsConfig() : null), null);
  return (
    <ProgramPage
      title="Social Icons"
      program={PROGRAM}
      loadMembers={loadMembers}
      rules={config}
      extra={{ tab: { value: 'points', label: 'Points' }, permission: RULES_ACCESS, body: () => <PointsSettings config={config} loading={loading} error={error} canEdit={can('si:config:write')} onSaved={reload} /> }}
    />
  );
}
