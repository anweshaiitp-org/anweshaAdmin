'use client';

import React, { useCallback } from 'react';
import type { EntitlementLookup } from '@/types/fest';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchEntitlement } from '@/lib/festService';
import OrderDetailDrawer from '@/components/fest/OrderDetailDrawer';
import EntitlementCard from '@/components/fest/passes/EntitlementCard';
import UserSearchPanel from '@/components/fest/passes/UserSearchPanel';
import PageHeader from '@/components/ui/PageHeader';
import { ErrorState, TableSkeleton } from '@/components/ui/States';

function LookupResult({ userId, dark, canManage, onOpenOrder }: { userId: string; dark: boolean; canManage: boolean; onOpenOrder: (orderId: string) => void }) {
  const loader = useCallback(() => fetchEntitlement(userId), [userId]);
  const { data, error, reload, setData } = useFestResource<EntitlementLookup>(loader, true, 'The pass could not be loaded.');
  if (!data) return error ? <ErrorState message={error} onRetry={reload} compact /> : <TableSkeleton rows={4} />;
  return <EntitlementCard lookup={data} userId={userId} dark={dark} canManage={canManage} onOpenOrder={onOpenOrder} onChange={(entitlement) => setData((current) => (current ? { ...current, entitlement } : current))} />;
}

export default function PassLookupPage() {
  const { isDarkMode: dark } = useAuth();
  const { canManage } = useFestAccess();
  const [userId, setUserId] = useUrlState('user', '');
  const [orderId, setOrderId] = useUrlState('order', '');
  const closeOrder = useCallback(() => setOrderId(''), [setOrderId]);
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Pass lookup" description="The pass and the bed of one person." />
      <UserSearchPanel dark={dark} selectedUserId={userId || null} onSelect={setUserId} />
      {userId && <LookupResult key={userId} userId={userId} dark={dark} canManage={canManage} onOpenOrder={setOrderId} />}
      <OrderDetailDrawer orderId={orderId || null} dark={dark} canManage={canManage} onClose={closeOrder} onUpdated={() => undefined} />
    </div>
  );
}
