'use client';

import React, { useCallback, useMemo } from 'react';
import { FiInfo } from 'react-icons/fi';
import type { AdminFestOrder } from '@/types/fest';
import { usePaged, useRows } from '@/hooks/usePaged';
import { InnerPager } from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAttentionOrders } from '@/hooks/useFestOrders';
import { formatINR } from '@/lib/festFormat';
import { useUrlState } from '@/hooks/useUrlState';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '../LoadingBlock';
import OrderDetailDrawer from '../OrderDetailDrawer';
import OrdersTable from '../OrdersTable';
import Section from '@/components/ui/Section';
import EmptyOrders from './EmptyOrders';
import OrdersToolbar from './OrdersToolbar';
import { exportOrdersCsv, filterOrders } from './orderFilters';

interface AttentionOrdersViewProps {
  dark: boolean;
  canManage: boolean;
}

function Group({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <Section title={title} flush>
      <p className="border-b border-line px-4 py-2.5 text-sm text-ink-2">{hint}</p>
      {children}
    </Section>
  );
}

export default function AttentionOrdersView({ dark, canManage }: AttentionOrdersViewProps) {
  const { refunds, fulfilment, truncated, loading, error, refresh, update } = useAttentionOrders();
  const [query, setQuery] = useUrlState('q', '');
  const [openId, setOpenId] = useUrlState('order', '');
  const open = useCallback((order: AdminFestOrder) => setOpenId(order.order_id), [setOpenId]);
  const close = useCallback(() => setOpenId(''), [setOpenId]);
  const visibleRefunds = useMemo(() => filterOrders(refunds, query), [refunds, query]);
  const visibleFulfilment = useMemo(() => filterOrders(fulfilment, query), [fulfilment, query]);
  const [size, setSize] = useRows();
  const refundList = usePaged(visibleRefunds, size, { key: query, name: 'refunds', stay: true });
  const openList = usePaged(visibleFulfilment, size, { key: query, name: 'unfinished', stay: true });
  const refundTotal = refunds.reduce((sum, order) => sum + order.total_amount, 0);

  if (loading && refunds.length === 0 && fulfilment.length === 0) return <LoadingBlock label="Scanning orders that need attention" dark={dark} />;
  if (error && refunds.length === 0 && fulfilment.length === 0) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <OrdersToolbar
        query={query}
        onQuery={setQuery}
        onRefresh={refresh}
        refreshing={loading}
        canExport={visibleRefunds.length + visibleFulfilment.length > 0}
        onExport={() => exportOrdersCsv([...visibleRefunds, ...visibleFulfilment], 'fest-orders-needs-attention.csv')}
        summary={`${refunds.length} to refund, ${fulfilment.length} not finished`}
      >
        <RowsSelect value={size} onChange={setSize} />
      </OrdersToolbar>

      {truncated && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-100 px-3 py-2.5 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
          <FiInfo size={14} className="mt-0.5 shrink-0" />
          Only the newest 2,000 orders of each status were checked. Older ones are in the status tabs.
        </div>
      )}

      <Group
        title={`Refund needed (${refunds.length})`}
        hint={`${formatINR(refundTotal)} was paid for bookings that could not be made. Pay it back in the payment gateway or by bank.`}
      >
        {visibleRefunds.length === 0 ? (
          <EmptyOrders title="No refunds pending" />
        ) : (
          <><OrdersTable orders={refundList.shown} dark={dark} canManage={canManage} onOpen={open} onUpdated={update} showPayer /><InnerPager {...refundList.pager} /></>
        )}
      </Group>

      <Group
        title={`Not finished (${fulfilment.length})`}
        hint="Passes, accounts or emails of these orders were not finished. Look at the error, then try again."
      >
        {visibleFulfilment.length === 0 ? (
          <EmptyOrders title="All orders are finished" />
        ) : (
          <><OrdersTable orders={openList.shown} dark={dark} canManage={canManage} onOpen={open} onUpdated={update} showPayer /><InnerPager {...openList.pager} /></>
        )}
      </Group>

      <OrderDetailDrawer orderId={openId || null} dark={dark} canManage={canManage} onClose={close} onUpdated={update} />
    </div>
  );
}
