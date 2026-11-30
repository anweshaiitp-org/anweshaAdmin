'use client';

import React, { useMemo } from 'react';
import { FiDownload } from 'react-icons/fi';
import type { AdminFestOrder, OrderStatus } from '@/types/fest';
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@/lib/festConstants';
import { isOrderOverdue } from '@/lib/festFormat';
import OrdersTable from '@/components/fest/OrdersTable';
import EmptyOrders from '@/components/fest/orders/EmptyOrders';
import { exportOrdersCsv } from '@/components/fest/orders/orderFilters';
import { festCard, festChip, festGhostButton } from '@/components/fest/styles';

export type OrderFilter = 'ALL' | 'OVERDUE' | OrderStatus;

interface FestOrdersTabProps {
  formId: string;
  orders: AdminFestOrder[];
  paymentDueAt?: string;
  filter: OrderFilter;
  dark: boolean;
  canManage: boolean;
  onFilter: (filter: OrderFilter) => void;
  onOpen: (order: AdminFestOrder) => void;
  onUpdated: (order: AdminFestOrder) => void;
}

export default function FestOrdersTab({ formId, orders, paymentDueAt, filter, dark, canManage, onFilter, onOpen, onUpdated }: FestOrdersTabProps) {
  const sorted = useMemo(() => [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at)), [orders]);
  const visible = useMemo(
    () =>
      sorted.filter((order) =>
        filter === 'ALL' ? true : filter === 'OVERDUE' ? isOrderOverdue(order, paymentDueAt) : order.status === filter
      ),
    [sorted, filter, paymentDueAt]
  );
  const counts = useMemo(
    () => ({
      overdue: orders.filter((order) => isOrderOverdue(order, paymentDueAt)).length,
      byStatus: ORDER_STATUSES.reduce((acc, status) => ({ ...acc, [status]: orders.filter((order) => order.status === status).length }), {} as Record<OrderStatus, number>)
    }),
    [orders, paymentDueAt]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onFilter('ALL')} className={festChip(filter === 'ALL', dark)}>
            All ({orders.length})
          </button>
          {counts.overdue > 0 && (
            <button type="button" onClick={() => onFilter('OVERDUE')} className={festChip(filter === 'OVERDUE', dark)}>
              Overdue ({counts.overdue})
            </button>
          )}
          {ORDER_STATUSES.filter((status) => counts.byStatus[status] > 0).map((status) => (
            <button key={status} type="button" onClick={() => onFilter(status)} className={festChip(filter === status, dark)}>
              {ORDER_STATUS_LABELS[status]} ({counts.byStatus[status]})
            </button>
          ))}
        </div>
        <button type="button" disabled={!visible.length} onClick={() => exportOrdersCsv(visible, `form-${formId}-orders.csv`)} className={festGhostButton(dark)}>
          <FiDownload size={14} /> Export CSV
        </button>
      </div>
      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <EmptyOrders title={orders.length ? 'No orders match this filter' : 'No orders yet'} hint={orders.length ? undefined : 'Orders appear when the leader checks out members.'} />
        ) : (
          <OrdersTable orders={visible} dark={dark} canManage={canManage} onOpen={onOpen} onUpdated={onUpdated} paymentDueAt={paymentDueAt} />
        )}
      </div>
    </div>
  );
}
