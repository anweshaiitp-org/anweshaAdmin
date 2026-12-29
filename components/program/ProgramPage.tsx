'use client';

import React, { useState } from 'react';
import { useAccess } from '@/context/AccessContext';
import { useCaResource } from '@/hooks/useCaResource';
import { useUrlState } from '@/hooks/useUrlState';
import PageHeader from '@/components/ui/PageHeader';
import { ErrorState, NoAccess, TableSkeleton } from '@/components/ui/States';
import Tabs, { type TabItem } from '@/components/ui/Tabs';
import Applications from './Applications';
import Leaderboard from './Leaderboard';
import ProgramOverview from './ProgramOverview';
import Submissions from './Submissions';
import type { Program, ProgramMember, Queue } from './types';
import type { PointsRules } from './points';

const QUEUES: Queue[] = ['social', 'offline', 'sponsor'];
type Counts = Record<Queue, number>;

const loadCounts = async (program: Program): Promise<Counts> => {
  const [social, offline, sponsor] = await Promise.all([program.submissions('social', 'PENDING'), program.submissions('offline', 'PENDING'), program.submissions('sponsor', 'SUBMITTED')]);
  return { social: social.length, offline: offline.length, sponsor: sponsor.length };
};

interface Props {
  title: string;
  program: Program;
  loadMembers: () => Promise<ProgramMember[]>;
  /** How many points things are worth. Null when they could not be read; the server still counts them. */
  rules: PointsRules | null;
  /** Views that only one of the two programs has. */
  extra?: { tab: TabItem<string>; permission: string[]; body: (version: number) => React.ReactNode };
}

export default function ProgramPage({ title, program, loadMembers, rules, extra }: Props) {
  const { can } = useAccess();
  const [tab, setTab] = useUrlState('tab', 'overview');
  const [version, setVersion] = useState(0);
  const readApplications = `${program.prefix}:applications:read`;
  const mayRead = can(readApplications);
  const mayQueue = (type: Queue) => can([readApplications, `${program.prefix}:${type}:review`]);
  const mayAnyQueue = QUEUES.some(mayQueue);
  const { data: members, loading, error, reload } = useCaResource<ProgramMember[] | null>(`${program.prefix}-members-${mayRead}`, async () => (mayRead ? loadMembers() : null), null);
  const { data: counts, reload: reloadCounts } = useCaResource<Counts | null>(`${program.prefix}-queue-${mayAnyQueue}`, async () => (mayAnyQueue ? loadCounts(program) : null), null);
  const changed = () => { reload(); reloadCounts(); };
  const waiting = members?.filter((item) => item.status === 'PENDING').length;

  const body = () => {
    if (extra && tab === extra.tab.value) return can(extra.permission) ? extra.body(version) : <NoAccess permission={extra.permission} />;
    const queue = QUEUES.find((item) => item === tab);
    if (queue) return mayQueue(queue) ? <Submissions key={`${queue}-${version}`} program={program} type={queue} rules={rules} onReviewed={changed} /> : <NoAccess permission={`${program.prefix}:${queue}:review`} />;
    if (tab === 'leaderboard') return <Leaderboard key={version} program={program} />;
    if (!mayRead) return <NoAccess permission={readApplications} />;
    if (error && !members) return <ErrorState message={error} onRetry={changed} />;
    if (tab === 'applications') return members ? <Applications program={program} members={members} onChanged={changed} /> : <TableSkeleton />;
    return <ProgramOverview program={program} members={members || []} loading={!members} onLeaderboard={() => setTab('leaderboard')} />;
  };

  return (
    <div className="space-y-5">
      <PageHeader title={title} onRefresh={() => { changed(); setVersion((value) => value + 1); }} refreshing={loading} />
      <Tabs
        label={title}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'overview', label: 'Overview' },
          { value: 'applications', label: 'Applications', count: waiting, alert: true },
          { value: 'social', label: 'Social posts', count: counts?.social, alert: true },
          { value: 'offline', label: 'Offline work', count: counts?.offline, alert: true },
          { value: 'sponsor', label: 'Sponsors', count: counts?.sponsor, alert: true },
          { value: 'leaderboard', label: 'Leaderboard' },
          ...(extra ? [extra.tab] : []),
        ]}
      />
      {body()}
    </div>
  );
}
