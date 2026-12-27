'use client';

import React, { use, useState } from 'react';
import { FiActivity, FiSearch, FiSettings, FiShoppingBag, FiSliders } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchFestConfig, fetchFestOverview } from '@/lib/festService';
import ErrorState from '@/components/events/ErrorState';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import FestConfigForm from '@/components/fest/settings/FestConfigForm';
import FestOverviewPanel from '@/components/fest/settings/FestOverviewPanel';
import { festTab } from '@/components/fest/styles';

type Tab = 'overview' | 'settings';

const loadConfig = async () => (await fetchFestConfig()).config;
const loadOverview = () => fetchFestOverview();

export default function FestSettingsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = use(searchParams);
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage, isLoading } = useFestAccess();
  const [tab, setTab] = useState<Tab>(params.tab === 'settings' ? 'settings' : 'overview');

  const config = useFestResource(loadConfig, canView, 'Failed to load fest settings');
  const overview = useFestResource(loadOverview, canView, 'Failed to load fest overview');

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canView) return <Unauthorized />;

  const refresh = () => {
    config.reload();
    overview.reload();
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiSettings}
        title="Fest Settings"
        subtitle="Fest days, pass and bed prices, website sales switches and live numbers"
        refreshing={config.loading || overview.loading}
        onRefresh={refresh}
        links={[
          { href: '/admin/fest/orders', label: 'Orders', icon: FiShoppingBag },
          { href: '/admin/fest/passes', label: 'Pass lookup', icon: FiSearch }
        ]}
      />

      <div className={`flex items-center gap-2 border-b overflow-x-auto ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
        <button type="button" onClick={() => setTab('overview')} className={festTab(tab === 'overview', dark)}>
          <FiActivity size={16} /> Overview
        </button>
        <button type="button" onClick={() => setTab('settings')} className={festTab(tab === 'settings', dark)}>
          <FiSliders size={16} /> Settings
        </button>
      </div>

      {tab === 'overview' &&
        (overview.loading && !overview.data ? (
          <LoadingBlock label="Loading fest overview…" dark={dark} />
        ) : overview.error && !overview.data ? (
          <ErrorState message={overview.error} onRetry={overview.reload} />
        ) : overview.data ? (
          <FestOverviewPanel overview={overview.data} dark={dark} />
        ) : null)}

      {tab === 'settings' &&
        (config.loading && !config.data ? (
          <LoadingBlock label="Loading fest settings…" dark={dark} />
        ) : config.error && !config.data ? (
          <ErrorState message={config.error} onRetry={config.reload} />
        ) : config.data ? (
          <FestConfigForm
            key={config.data.updated_at || 'initial'}
            config={config.data}
            dark={dark}
            canManage={canManage}
            onSaved={(saved) => config.setData(() => saved)}
          />
        ) : null)}
    </div>
  );
}
