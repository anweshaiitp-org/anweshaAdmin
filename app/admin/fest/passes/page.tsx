'use client';

import React, { use, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiSearch, FiSettings, FiShoppingBag } from 'react-icons/fi';
import type { EntitlementLookup } from '@/types/fest';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchEntitlement } from '@/lib/festService';
import ErrorState from '@/components/events/ErrorState';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import OrderDetailDrawer from '@/components/fest/OrderDetailDrawer';
import EntitlementCard from '@/components/fest/passes/EntitlementCard';
import UserSearchPanel from '@/components/fest/passes/UserSearchPanel';

function LookupResult({ userId, dark, canManage, onOpenOrder }: { userId: string; dark: boolean; canManage: boolean; onOpenOrder: (orderId: string) => void }) {
  const loader = useCallback(() => fetchEntitlement(userId), [userId]);
  const { data, loading, error, reload, setData } = useFestResource<EntitlementLookup>(loader, true, 'Failed to load pass details');

  if (loading && !data) return <LoadingBlock label="Loading pass…" dark={dark} />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <EntitlementCard
      lookup={data}
      userId={userId}
      dark={dark}
      canManage={canManage}
      onOpenOrder={onOpenOrder}
      onChange={(entitlement) => setData((current) => (current ? { ...current, entitlement } : current))}
    />
  );
}

export default function PassLookupPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = use(searchParams);
  const initialUser = typeof params.user === 'string' ? params.user : null;
  const router = useRouter();
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage, isLoading } = useFestAccess();
  const [userId, setUserId] = useState<string | null>(initialUser);
  const [orderId, setOrderId] = useState<string | null>(null);
  const closeOrder = useCallback(() => setOrderId(null), []);

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canView) return <Unauthorized />;

  const select = (id: string) => {
    setUserId(id);
    router.replace(`/admin/fest/passes?user=${encodeURIComponent(id)}`, { scroll: false });
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiSearch}
        title="Pass Lookup"
        subtitle="Find anyone's fest pass and bed, and revoke or restore their pass"
        links={[
          { href: '/admin/fest', label: 'Fest settings', icon: FiSettings },
          { href: '/admin/fest/orders', label: 'Orders', icon: FiShoppingBag }
        ]}
      />
      <UserSearchPanel dark={dark} selectedUserId={userId} onSelect={select} />
      {userId && <LookupResult key={userId} userId={userId} dark={dark} canManage={canManage} onOpenOrder={setOrderId} />}
      <OrderDetailDrawer orderId={orderId} dark={dark} canManage={canManage} onClose={closeOrder} onUpdated={() => undefined} />
    </div>
  );
}
