'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useUrlState } from '@/hooks/useUrlState';
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@/lib/festConstants';
import AttentionOrdersView from '@/components/fest/orders/AttentionOrdersView';
import StatusOrdersView from '@/components/fest/orders/StatusOrdersView';
import PageHeader from '@/components/ui/PageHeader';
import Tabs from '@/components/ui/Tabs';

const ATTENTION = 'ATTENTION';

export default function FestOrdersPage() {
  const { isDarkMode: dark } = useAuth();
  const { canManage } = useFestAccess();
  const [status, setStatus] = useUrlState('status', 'PENDING_PAYMENT');
  const [view, setView] = useUrlState('view', '');
  const current = ORDER_STATUSES.find((item) => item === status) || 'PENDING_PAYMENT';
  const tab = view === 'attention' ? ATTENTION : current;

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" />
      <Tabs
        label="Orders"
        value={tab}
        onChange={(next) => { setView(next === ATTENTION ? 'attention' : ''); if (next !== ATTENTION) setStatus(next); }}
        items={[{ value: ATTENTION, label: 'Needs attention' }, ...ORDER_STATUSES.map((item) => ({ value: item, label: ORDER_STATUS_LABELS[item] }))]}
      />
      {tab === ATTENTION ? <AttentionOrdersView dark={dark} canManage={canManage} /> : <StatusOrdersView key={current} status={current} dark={dark} canManage={canManage} />}
    </div>
  );
}
