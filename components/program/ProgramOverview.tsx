import React from 'react';
import { FiAward, FiBookOpen, FiUserPlus, FiUsers } from 'react-icons/fi';
import { count } from '@/lib/format';
import BarList from '@/components/ui/BarList';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import type { Program, ProgramMember } from './types';

const SOURCES: [keyof ProgramMember, string][] = [
  ['points_referrals', 'Referrals'], ['points_events', 'Event registrations'], ['points_paid', 'Paid registrations'], ['points_social', 'Social posts'],
  ['points_offline', 'Offline publicity'], ['points_sponsorship', 'Sponsors'], ['points_milestones', 'Milestones'],
];

export default function ProgramOverview({ program, members, loading, onLeaderboard }: { program: Program; members: ProgramMember[]; loading: boolean; onLeaderboard: () => void }) {
  const approved = members.filter((item) => item.status === 'APPROVED');
  const sum = (key: keyof ProgramMember) => approved.reduce((total, item) => total + (Number(item[key]) || 0), 0);
  const top = [...approved].sort((a, b) => (b.total_points || 0) - (a.total_points || 0)).slice(0, 7);
  const points = (value: number) => `${count(value)} points`;
  return (
    <div className="space-y-5">
      <Stats
        loading={loading}
        items={[
          { label: `Active ${program.many}`, value: count(approved.length), icon: FiUsers },
          { label: 'Colleges', value: count(new Set(approved.map((item) => item.college_name.trim().toUpperCase())).size), icon: FiBookOpen },
          { label: 'People they brought', value: count(sum('referral_count')), note: `${count(sum('event_registration_count'))} registered, ${count(sum('paid_registration_count'))} paid`, icon: FiUserPlus },
          { label: 'Points given', value: count(sum('total_points')), icon: FiAward },
        ]}
      />
      {!loading && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Where points come from"><BarList items={SOURCES.map(([key, name]) => ({ key, label: name, value: sum(key), text: points(sum(key)) }))} /></Section>
          <Section title={`Top ${program.many}`} action={<button type="button" onClick={onLeaderboard} className="text-sm font-medium text-accent-ink hover:underline">Leaderboard</button>}>
            <BarList items={top.map((item) => ({ key: item.user_id, label: item.user_details?.full_name || 'Unknown', value: item.total_points || 0, text: points(item.total_points || 0) }))} empty="Nobody is approved yet." />
          </Section>
        </div>
      )}
    </div>
  );
}
