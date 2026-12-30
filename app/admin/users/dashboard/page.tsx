'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FiCheckCircle, FiHome, FiLock, FiUserCheck, FiUsers } from 'react-icons/fi';
import { fetchUserDashboard } from '@/lib/userService';
import { count, dayTime, errorText } from '@/lib/format';
import { roleName } from '@/lib/roleNames';
import { words } from '@/components/ui/Badge';
import BarList from '@/components/ui/BarList';
import { percent, slicesOf } from '@/components/ui/chart';
import Donut from '@/components/ui/Donut';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { ErrorState, PageSkeleton } from '@/components/ui/States';

interface Statistics {
  kpis: { totalRegistrations?: number; completedProfiles?: number; verifiedAttendees?: number; accommodationDemands?: number; lockedAccounts?: number };
  demographics?: { userTypes?: Record<string, number>; genders?: Record<string, number>; topColleges?: { collegeName: string; count: number }[] };
  verificationFunnel?: { idCardStatus?: Record<string, number>; emailVerification?: { verified: number; unverified: number } };
  roles?: Record<string, number>;
  cachedAt?: string;
}

const bars = (values: Record<string, number> | undefined, name: (key: string) => string = words) => {
  const list = Object.entries(values || {}).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  const total = list.reduce((sum, [, value]) => sum + value, 0);
  return list.map(([key, value]) => ({ key, label: name(key), value, text: count(value), note: `${Math.round((value / total) * 100)}%` }));
};

export default function UserStatisticsPage() {
  const [data, setData] = useState<Statistics | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchUserDashboard<Statistics>();
      if (!res?.data?.kpis) throw new Error('The server sent no statistics.');
      setData(res.data);
    } catch (err) {
      setError(errorText(err, 'The statistics could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  if (!data) return error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton />;
  const { kpis, demographics, verificationFunnel, roles } = data;
  const total = kpis.totalRegistrations || 0;
  const part = (value = 0) => ({ value: count(value), note: `${percent(value, total)} of all users`, share: total ? value / total : 0 });
  const email = verificationFunnel?.emailVerification;
  const emails = (email?.verified || 0) + (email?.unverified || 0);
  const staff = Object.fromEntries(Object.entries(roles || {}).filter(([role]) => role !== 'USER'));

  return (
    <div className="space-y-5">
      <PageHeader title="User statistics" description={data.cachedAt ? `Counted ${dayTime(data.cachedAt)}` : undefined} onRefresh={() => void load()} refreshing={loading} />
      <Stats
        items={[
          { label: 'Users', value: count(total), href: '/admin/users', icon: FiUsers },
          { label: 'Complete profiles', ...part(kpis.completedProfiles), icon: FiUserCheck },
          { label: 'Verified ID', ...part(kpis.verifiedAttendees), icon: FiCheckCircle },
          { label: 'Need a stay', ...part(kpis.accommodationDemands), icon: FiHome },
          { label: 'Locked accounts', value: count(kpis.lockedAccounts), icon: FiLock },
        ]}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Top colleges"><BarList items={(demographics?.topColleges || []).slice(0, 8).map((item) => ({ key: item.collegeName, label: item.collegeName, value: item.count, text: count(item.count) }))} /></Section>
        <Section title="ID cards"><BarList items={bars(verificationFunnel?.idCardStatus)} /></Section>
        <Section title="Type of user"><Donut slices={slicesOf(demographics?.userTypes, ['STUDENT', 'NON_STUDENT', 'ALUMNI', 'FACULTY'], words)} center={{ value: count(total), label: 'users' }} /></Section>
        <Section title="Gender"><Donut slices={slicesOf(demographics?.genders, ['MALE', 'FEMALE', 'OTHER'], words)} center={{ value: count(total), label: 'users' }} /></Section>
        <Section title="Email"><Donut slices={[{ key: 'yes', label: 'Verified', value: email?.verified || 0, color: 'good' }, { key: 'no', label: 'Not verified', value: email?.unverified || 0, color: 'wait' }]} center={{ value: percent(email?.verified || 0, emails), label: 'verified' }} /></Section>
        <Section title="Staff by role"><BarList items={bars(staff, roleName)} /></Section>
      </div>
    </div>
  );
}
