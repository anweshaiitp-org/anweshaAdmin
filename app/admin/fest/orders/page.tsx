'use client';

import React, { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiAlertTriangle, FiSearch, FiSettings, FiShoppingBag } from 'react-icons/fi';
import type { OrderStatus } from '@/types/fest';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@/lib/festConstants';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import AttentionOrdersView from '@/components/fest/orders/AttentionOrdersView';
import StatusOrdersView from '@/components/fest/orders/StatusOrdersView';
import { festTab } from '@/components/fest/styles';

type View = OrderStatus | 'ATTENTION';

type SearchParams = { [key: string]: string | string[] | undefined };

const resolveView = (params: SearchParams): View => {
  if (params.view === 'attention') return 'ATTENTION';
  const status = typeof params.status === 'string' ? params.status : '';
  return ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : 'PENDING_PAYMENT';
};

export default function FestOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = use(searchParams);
  const router = useRouter();
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage, isLoading } = useFestAccess();
  const [view, setView] = useState<View>(() => resolveView(params));

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canView) return <Unauthorized />;

  const select = (next: View) => {
    setView(next);
    router.replace(next === 'ATTENTION' ? '/admin/fest/orders?view=attention' : `/admin/fest/orders?status=${next}`, { scroll: false });
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiShoppingBag}
        title="Fest Orders"
        subtitle="Website, group and contingent checkouts. Record offline payments, cancel unpaid orders and fix fulfilment."
        links={[
          { href: '/admin/fest', label: 'Fest settings', icon: FiSettings },
          { href: '/admin/fest/passes', label: 'Pass lookup', icon: FiSearch }
        ]}
      />

      <div className={`flex items-center gap-1 border-b overflow-x-auto ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
        <button type="button" onClick={() => select('ATTENTION')} className={festTab(view === 'ATTENTION', dark)}>
          <FiAlertTriangle size={15} className={view === 'ATTENTION' ? '' : 'text-rose-500'} /> Needs attention
        </button>
        {ORDER_STATUSES.map((status) => (
          <button key={status} type="button" onClick={() => select(status)} className={festTab(view === status, dark)}>
            {ORDER_STATUS_LABELS[status]}
          </button>
        ))}
      </div>

      {view === 'ATTENTION' ? (
        <AttentionOrdersView dark={dark} canManage={canManage} />
      ) : (
        <StatusOrdersView key={view} status={view} dark={dark} canManage={canManage} />
      )}
    </div>
  );
}
