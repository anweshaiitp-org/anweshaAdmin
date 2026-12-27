'use client';

import React, { useMemo, useState } from 'react';
import { useCaResource } from '@/hooks/useCaResource';
import { FiAward, FiBriefcase, FiClock, FiImage, FiShare2, FiSliders, FiStar, FiTrendingUp, FiUserCheck, FiUsers } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import FestPageHeader from '@/components/fest/FestPageHeader';
import StatTile from '@/components/fest/StatTile';
import { festCard, festMuted, festTab } from '@/components/fest/styles';
import ApplicationsTab from '@/components/social-icon/ApplicationsTab';
import SubmissionsTab from '@/components/social-icon/SubmissionsTab';
import LeaderboardTab from '@/components/social-icon/LeaderboardTab';
import PointsConfigTab from '@/components/social-icon/PointsConfigTab';
import {
  fetchApplications,
  fetchOfflineSubmissions,
  fetchPointsConfig,
  fetchSocialSubmissions,
  fetchSponsorLeads
} from '@/lib/socialIconService';
import type { SIPointsConfig, SocialIcon } from '@/types/socialIcon';

type Tab = 'overview' | 'applications' | 'social' | 'offline' | 'sponsor' | 'leaderboard' | 'points';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: FiTrendingUp },
  { id: 'applications', label: 'Applications', icon: FiUserCheck },
  { id: 'social', label: 'Social posts', icon: FiShare2 },
  { id: 'offline', label: 'Offline publicity', icon: FiImage },
  { id: 'sponsor', label: 'Sponsor leads', icon: FiBriefcase },
  { id: 'leaderboard', label: 'Leaderboard', icon: FiAward },
  { id: 'points', label: 'Points', icon: FiSliders }
];

interface QueueCounts {
  social: number;
  offline: number;
  sponsor: number;
}

export default function SocialIconAdminPage() {
  const { isDarkMode: dark } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: ambassadors, loading, error, reload: reloadAmbassadors } = useCaResource<SocialIcon[]>('si-applications', () => fetchApplications('ALL'), []);
  const { data: queue, reload: reloadQueue } = useCaResource<QueueCounts | null>(
    'si-queue',
    async () => {
      const [social, offline, sponsor] = await Promise.all([
        fetchSocialSubmissions('PENDING'),
        fetchOfflineSubmissions('PENDING'),
        fetchSponsorLeads('SUBMITTED')
      ]);
      return { social: social.length, offline: offline.length, sponsor: sponsor.length };
    },
    null
  );

  const {
    data: config,
    loading: configLoading,
    error: configError,
    reload: reloadConfig
  } = useCaResource<SIPointsConfig | null>('si-config', fetchPointsConfig, null);

  const load = () => {
    reloadAmbassadors();
    reloadQueue();
    reloadConfig();
  };

  const refresh = () => {
    load();
    setRefreshKey((k) => k + 1);
  };

  const stats = useMemo(() => {
    const approved = ambassadors.filter((a) => a.status === 'APPROVED');
    const sum = (key: keyof SocialIcon) => approved.reduce((acc, a) => acc + (Number(a[key]) || 0), 0);
    return {
      approved: approved.length,
      pending: ambassadors.filter((a) => a.status === 'PENDING').length,
      colleges: new Set(approved.map((a) => a.college_name.trim().toUpperCase())).size,
      referrals: sum('referral_count'),
      eventRegs: sum('event_registration_count'),
      paidRegs: sum('paid_registration_count'),
      points: sum('total_points'),
      breakdown: [
        { label: 'Referrals', value: sum('points_referrals') },
        { label: 'Event registrations', value: sum('points_events') },
        { label: 'Paid registrations', value: sum('points_paid') },
        { label: 'Social media', value: sum('points_social') },
        { label: 'Offline publicity', value: sum('points_offline') },
        { label: 'Sponsorship', value: sum('points_sponsorship') },
        { label: 'Milestones', value: sum('points_milestones') }
      ],
      top: [...approved].sort((a, b) => (b.total_points || 0) - (a.total_points || 0)).slice(0, 5)
    };
  }, [ambassadors]);

  const v = (n: number) => (loading ? '…' : n.toLocaleString('en-IN'));
  const maxBreakdown = Math.max(1, ...stats.breakdown.map((b) => b.value));

  return (
    <div className={`min-h-screen p-4 md:p-8 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-7xl mx-auto space-y-6">
        <FestPageHeader
          icon={FiStar}
          title="Anwesha Social Icon"
          subtitle="Approve Social Icons, review their social, offline and sponsor work, track the leaderboard and set the points."
          refreshing={loading}
          onRefresh={refresh}
        />

        {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-500">{error}</p>}

        <div className={`flex gap-1 overflow-x-auto border-b ${dark ? 'border-gray-700' : 'border-gray-200'}`} role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => {
            const badge = id === 'applications' ? stats.pending : id === 'social' || id === 'offline' || id === 'sponsor' ? queue?.[id] : 0;
            return (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={festTab(tab === id, dark)}>
                <Icon size={15} /> {label}
                {!!badge && <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">{badge}</span>}
              </button>
            );
          })}
        </div>

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatTile dark={dark} label="Active Social Icons" value={v(stats.approved)} icon={FiUsers} tone="violet" hint={`${v(stats.pending)} waiting for approval`} onClick={() => setTab('applications')} />
              <StatTile dark={dark} label="Colleges reached" value={v(stats.colleges)} icon={FiTrendingUp} tone="emerald" hint="Distinct colleges with an approved Social Icon" />
              <StatTile dark={dark} label="Referred sign-ups" value={v(stats.referrals)} icon={FiUserCheck} tone="sky" hint={`${v(stats.eventRegs)} event regs · ${v(stats.paidRegs)} paid`} />
              <StatTile dark={dark} label="Points awarded" value={v(stats.points)} icon={FiAward} tone="amber" hint="Across all approved Social Icons" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatTile dark={dark} label="Social posts to review" value={queue ? queue.social : '—'} icon={FiShare2} tone="rose" onClick={() => setTab('social')} />
              <StatTile dark={dark} label="Offline proofs to review" value={queue ? queue.offline : '—'} icon={FiImage} tone="rose" onClick={() => setTab('offline')} />
              <StatTile dark={dark} label="New sponsor leads" value={queue ? queue.sponsor : '—'} icon={FiBriefcase} tone="rose" onClick={() => setTab('sponsor')} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className={`p-5 ${festCard(dark)}`}>
                <h2 className="font-bold mb-4">Where points come from</h2>
                <ul className="space-y-3">
                  {stats.breakdown.map((b) => (
                    <li key={b.label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>{b.label}</span>
                        <span className="tabular-nums font-semibold">{b.value.toLocaleString('en-IN')}</span>
                      </div>
                      <div className={`h-2 rounded-full ${dark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                        <div className="h-2 rounded-full bg-violet-500" style={{ width: `${(b.value / maxBreakdown) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className={`p-5 ${festCard(dark)}`}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold">Top Social Icons</h2>
                  <button type="button" onClick={() => setTab('leaderboard')} className="text-xs font-semibold text-violet-500 hover:underline cursor-pointer">
                    Full leaderboard
                  </button>
                </div>
                {stats.top.length === 0 ? (
                  <p className={`text-sm ${festMuted(dark)}`}>{loading ? 'Loading…' : 'No approved Social Icons yet.'}</p>
                ) : (
                  <ol className="space-y-3">
                    {stats.top.map((a, i) => (
                      <li key={a.user_id} className="flex items-center gap-3">
                        <span className="w-6 text-center font-black tabular-nums">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold truncate">{a.user_details?.full_name || 'Unknown'}</p>
                          <p className={`text-xs truncate ${festMuted(dark)}`}>{a.college_name}</p>
                        </div>
                        <span className="tabular-nums font-bold text-violet-500">{a.total_points || 0}</span>
                      </li>
                    ))}
                  </ol>
                )}
                {!loading && stats.pending > 0 && (
                  <button type="button" onClick={() => setTab('applications')} className="mt-5 flex items-center gap-2 text-sm text-amber-500 hover:underline cursor-pointer">
                    <FiClock size={14} /> {stats.pending} application{stats.pending === 1 ? '' : 's'} waiting for review
                  </button>
                )}
              </section>
            </div>
          </div>
        )}

        {tab === 'applications' && <ApplicationsTab dark={dark} ambassadors={ambassadors} loading={loading} error={error} onChanged={load} />}
        {(tab === 'social' || tab === 'offline' || tab === 'sponsor') && <SubmissionsTab key={`${tab}-${refreshKey}`} dark={dark} type={tab} config={config} onReviewed={load} />}
        {tab === 'leaderboard' && <LeaderboardTab key={refreshKey} dark={dark} />}
        {tab === 'points' && <PointsConfigTab dark={dark} config={config} loading={configLoading} error={configError} onSaved={reloadConfig} />}
      </div>
    </div>
  );
}
