'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import type { AdminFestOrder, OrderStatus } from '@/types/fest';
import { ORDER_STATUS_LABELS } from '@/lib/festConstants';
import { usePagedOrders } from '@/hooks/useFestOrders';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '../LoadingBlock';
import OrderDetailDrawer from '../OrderDetailDrawer';
import OrdersTable from '../OrdersTable';
import { festCard, festGhostButton } from '../styles';
import EmptyOrders from './EmptyOrders';
import OrdersToolbar from './OrdersToolbar';
import { exportOrdersCsv, filterOrders } from './orderFilters';

interface StatusOrdersViewProps {
  status: OrderStatus;
  dark: boolean;
  canManage: boolean;
}

export default function StatusOrdersView({ status, dark, canManage }: StatusOrdersViewProps) {
  const { orders, loading, loadingMore, error, hasMore, loadMore, refresh, update } = usePagedOrders(status);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const visible = useMemo(() => filterOrders(orders, query), [orders, query]);
  const open = useCallback((order: AdminFestOrder) => setOpenId(order.order_id), []);
  const close = useCallback(() => setOpenId(null), []);

  if (loading && orders.length === 0) return <LoadingBlock label={`Loading ${ORDER_STATUS_LABELS[status].toLowerCase()} orders…`} dark={dark} />;
  if (error && orders.length === 0) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <div className="space-y-4">
      <OrdersToolbar
        dark={dark}
        query={query}
        onQuery={setQuery}
        onRefresh={refresh}
        refreshing={loading}
        canExport={visible.length > 0}
        onExport={() => exportOrdersCsv(visible, `fest-orders-${status.toLowerCase()}.csv`)}
        summary={`${visible.length} of ${orders.length} loaded${hasMore ? ' · more available' : ''}`}
      />
      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <EmptyOrders
            title={orders.length === 0 ? `No ${ORDER_STATUS_LABELS[status].toLowerCase()} orders` : 'No orders match your search'}
            hint={orders.length > 0 && hasMore ? 'Load more orders to search further.' : undefined}
          />
        ) : (
          <OrdersTable orders={visible} dark={dark} canManage={canManage} onOpen={open} onUpdated={update} showPayer />
        )}
      </div>
      {hasMore && (
        <div className="flex justify-center">
          <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className={festGhostButton(dark)}>
            {loadingMore && <FiRefreshCw className="animate-spin" size={14} />}
            {loadingMore ? 'Loading…' : 'Load more orders'}
          </button>
        </div>
      )}
      <OrderDetailDrawer orderId={openId} dark={dark} canManage={canManage} onClose={close} onUpdated={update} />
    </div>
  );
}
