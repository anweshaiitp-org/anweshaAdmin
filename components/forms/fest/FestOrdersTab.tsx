'use client';

import React, { useMemo } from 'react';
import { FiDownload } from 'react-icons/fi';
import type { AdminFestOrder, OrderStatus } from '@/types/fest';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from '@/lib/festConstants';
import { isOrderOverdue } from '@/lib/festFormat';
import OrdersTable from '@/components/fest/OrdersTable';
import EmptyOrders from '@/components/fest/orders/EmptyOrders';
import { exportOrdersCsv } from '@/components/fest/orders/orderFilters';
import { festCard } from '@/components/fest/styles';
import IconButton from '@/components/ui/IconButton';
import { control } from '@/components/ui/styles';

export type OrderFilter = 'ALL' | 'OVERDUE' | OrderStatus;

interface FestOrdersTabProps {
  formId: string;
  group: boolean;
  orders: AdminFestOrder[];
  paymentDueAt?: string;
  filter: OrderFilter;
  canManage: boolean;
  onFilter: (filter: OrderFilter) => void;
  onOpen: (order: AdminFestOrder) => void;
  onUpdated: (order: AdminFestOrder) => void;
}

export default function FestOrdersTab({ formId, group, orders, paymentDueAt, filter, canManage, onFilter, onOpen, onUpdated }: FestOrdersTabProps) {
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
  const [size, setSize] = useRows();
  const list = usePaged(visible, size, { key: filter, name: 'orders' });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select aria-label="Status" value={filter} onChange={(event) => onFilter(event.target.value as OrderFilter)} className={control}>
          <option value="ALL">All orders ({orders.length})</option>
          {(counts.overdue > 0 || filter === 'OVERDUE') && <option value="OVERDUE">Overdue ({counts.overdue})</option>}
          {ORDER_STATUSES.filter((status) => counts.byStatus[status] > 0 || filter === status).map((status) => <option key={status} value={status}>{ORDER_STATUS_LABELS[status]} ({counts.byStatus[status]})</option>)}
        </select>
        <span className="ml-auto"><RowsSelect value={size} onChange={setSize} /></span>
        <IconButton icon={FiDownload} label="Download as CSV" disabled={!visible.length} onClick={() => exportOrdersCsv(visible, `form-${formId}-orders.csv`)} />
      </div>
      <div className={`overflow-hidden ${festCard()}`}>
        {visible.length === 0 ? (
          <EmptyOrders title={orders.length ? 'No orders match this filter' : 'No orders yet'} hint={orders.length ? undefined : group ? 'Orders appear when members fill in the form.' : 'Orders appear when the leader checks out members.'} />
        ) : (
          <OrdersTable dark={false} orders={list.shown} canManage={canManage} onOpen={onOpen} onUpdated={onUpdated} paymentDueAt={paymentDueAt} />
        )}
      </div>
      <Pager {...list.pager} />
    </div>
  );
}
