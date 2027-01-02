'use client';

import React from 'react';
import { FiUsers } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchFestConfig, fetchFestOverview } from '@/lib/festService';
import FestConfigForm from '@/components/fest/settings/FestConfigForm';
import FestOverviewPanel from '@/components/fest/settings/FestOverviewPanel';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import { ErrorState, TableSkeleton } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';

const loadConfig = async () => (await fetchFestConfig()).config;
const loadOverview = () => fetchFestOverview();

export default function FestSettingsPage() {
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage } = useFestAccess();
  const [tab, setTab] = useUrlState('tab', 'overview');
  const config = useFestResource(loadConfig, canView, 'The settings could not be loaded.');
  const overview = useFestResource(loadOverview, canView, 'The overview could not be loaded.');
  const shown = tab === 'settings' ? config : overview;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fest"
        onRefresh={() => { config.reload(); overview.reload(); }}
        refreshing={config.loading || overview.loading}
        actions={canView && <IconButton icon={FiUsers} label="All registered people" tone="primary" href="/admin/fest/people" showLabel />}
      />
      <Tabs label="Fest" value={tab} onChange={setTab} items={[{ value: 'overview', label: 'Overview' }, { value: 'settings', label: 'Settings' }]} />
      {!shown.data ? (shown.error ? <ErrorState message={shown.error} onRetry={shown.reload} /> : <TableSkeleton />)
        : tab === 'settings'
          ? config.data && <FestConfigForm key={config.data.updated_at || 'initial'} config={config.data} dark={dark} canManage={canManage} onSaved={(saved) => config.setData(() => saved)} />
          : overview.data && <FestOverviewPanel overview={overview.data} />}
    </div>
  );
}
