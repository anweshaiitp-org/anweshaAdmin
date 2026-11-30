'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { FiAlertOctagon, FiAlertTriangle, FiInfo } from 'react-icons/fi';
import type { AdminFestOrder } from '@/types/fest';
import { useAttentionOrders } from '@/hooks/useFestOrders';
import { formatINR } from '@/lib/festFormat';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '../LoadingBlock';
import OrderDetailDrawer from '../OrderDetailDrawer';
import OrdersTable from '../OrdersTable';
import { festCard, festMuted } from '../styles';
import EmptyOrders from './EmptyOrders';
import OrdersToolbar from './OrdersToolbar';
import { exportOrdersCsv, filterOrders } from './orderFilters';

interface AttentionOrdersViewProps {
  dark: boolean;
  canManage: boolean;
}

function Group({ dark, icon: Icon, tone, title, hint, children }: { dark: boolean; icon: React.ElementType; tone: string; title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-xl shrink-0 ${tone}`}>
          <Icon size={16} />
        </div>
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          <p className={`text-xs ${festMuted(dark)}`}>{hint}</p>
        </div>
      </div>
      <div className={`overflow-hidden ${festCard(dark)}`}>{children}</div>
    </section>
  );
}

export default function AttentionOrdersView({ dark, canManage }: AttentionOrdersViewProps) {
  const { refunds, fulfilment, truncated, loading, error, refresh, update } = useAttentionOrders();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const open = useCallback((order: AdminFestOrder) => setOpenId(order.order_id), []);
  const close = useCallback(() => setOpenId(null), []);
  const visibleRefunds = useMemo(() => filterOrders(refunds, query), [refunds, query]);
  const visibleFulfilment = useMemo(() => filterOrders(fulfilment, query), [fulfilment, query]);
  const refundTotal = refunds.reduce((sum, order) => sum + order.total_amount, 0);

  if (loading && refunds.length === 0 && fulfilment.length === 0) return <LoadingBlock label="Scanning orders that need attention…" dark={dark} />;
  if (error && refunds.length === 0 && fulfilment.length === 0) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <OrdersToolbar
        dark={dark}
        query={query}
        onQuery={setQuery}
        onRefresh={refresh}
        refreshing={loading}
        canExport={visibleRefunds.length + visibleFulfilment.length > 0}
        onExport={() => exportOrdersCsv([...visibleRefunds, ...visibleFulfilment], 'fest-orders-needs-attention.csv')}
        summary={`${refunds.length} refund · ${fulfilment.length} fulfilment`}
      />

      {truncated && (
        <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-medium flex items-start gap-2">
          <FiInfo size={14} className="mt-0.5 shrink-0" />
          Only the most recent 2,000 orders per status were scanned. Open a status tab to page through older orders.
        </div>
      )}

      <Group
        dark={dark}
        icon={FiAlertOctagon}
        tone="bg-rose-500/10 text-rose-500"
        title={`Refund required (${refunds.length})`}
        hint={`Money was received but the booking could not be honoured. ${formatINR(refundTotal)} in total must be refunded manually through the payment gateway or bank.`}
      >
        {visibleRefunds.length === 0 ? (
          <EmptyOrders title="No refunds pending" />
        ) : (
          <OrdersTable orders={visibleRefunds} dark={dark} canManage={canManage} onOpen={open} onUpdated={update} showPayer />
        )}
      </Group>

      <Group
        dark={dark}
        icon={FiAlertTriangle}
        tone="bg-amber-500/10 text-amber-500"
        title={`Fulfilment failed or stuck (${fulfilment.length})`}
        hint="Paid, pay-later or cancelled orders whose passes, accounts or emails did not finish processing. Retry fulfilment after checking the error."
      >
        {visibleFulfilment.length === 0 ? (
          <EmptyOrders title="All orders are fulfilled" />
        ) : (
          <OrdersTable orders={visibleFulfilment} dark={dark} canManage={canManage} onOpen={open} onUpdated={update} showPayer />
        )}
      </Group>

      <OrderDetailDrawer orderId={openId} dark={dark} canManage={canManage} onClose={close} onUpdated={update} />
    </div>
  );
}
