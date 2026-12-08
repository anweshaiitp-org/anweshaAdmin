'use client';

import React from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import type { AdminFestOrder, OrderItemKind } from '@/types/fest';
import { CHANNEL_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/festConstants';
import { formatINR, formatIST, isOrderOverdue } from '@/lib/festFormat';
import { WORKSHOP_MODE_LABELS } from './workshops/workshopUtils';
import OrderActions from './OrderActions';
import { FulfillmentPill, OrderStatusPill, StatusPill } from './StatusPill';
import { festDivide, festMuted, festRowHover, festTableHead } from './styles';

interface OrdersTableProps {
  orders: AdminFestOrder[];
  dark: boolean;
  canManage: boolean;
  onOpen: (order: AdminFestOrder) => void;
  onUpdated: (order: AdminFestOrder) => void;
  paymentDueAt?: string;
  showPayer?: boolean;
}

const countKind = (order: AdminFestOrder, kind: OrderItemKind) => order.items.filter((item) => item.kind === kind).length;

export const summarizeItems = (order: AdminFestOrder) => {
  const parts: string[] = [];
  const passes = countKind(order, 'PASS');
  const beds = countKind(order, 'ACCOMMODATION');
  const fees = countKind(order, 'EVENT_FEE');
  const workshops = countKind(order, 'WORKSHOP');
  if (passes) parts.push(`${passes} pass${passes === 1 ? '' : 'es'}`);
  if (beds) parts.push(`${beds} bed${beds === 1 ? '' : 's'}`);
  if (fees) parts.push(`${fees} event fee${fees === 1 ? '' : 's'}`);
  if (workshops) parts.push(`${workshops} workshop${workshops === 1 ? '' : 's'}`);
  return parts.join(' · ') || `${order.items.length} items`;
};

const describeWorkshops = (order: AdminFestOrder) =>
  order.items
    .filter((item) => item.kind === 'WORKSHOP')
    .map((item) => (item.workshop_mode ? `${item.label} (${WORKSHOP_MODE_LABELS[item.workshop_mode]})` : item.label))
    .join(', ');

const describeMembers = (order: AdminFestOrder) => {
  const count = order.member_ids?.length || 1;
  return `${count} member${count === 1 ? '' : 's'}`;
};

function OrderRow({ order, dark, canManage, onOpen, onUpdated, paymentDueAt, showPayer }: Omit<OrdersTableProps, 'orders'> & { order: AdminFestOrder }) {
  const overdue = isOrderOverdue(order, paymentDueAt);
  const hasNotes = Boolean(order.refund_notes?.length);
  return (
    <tr
      onClick={() => onOpen(order)}
      className={`cursor-pointer transition-colors ${festRowHover(dark)} ${order.status === 'REFUND_REQUIRED' || hasNotes ? (dark ? 'bg-rose-950/20' : 'bg-rose-50/60') : ''}`}
    >
      <td className="py-3 px-4 align-top">
        <div className="font-mono text-xs font-semibold">{order.order_id}</div>
        <div className={`text-[11px] mt-0.5 ${festMuted(dark)}`}>{formatIST(order.created_at)}</div>
        <div className={`text-[11px] ${festMuted(dark)}`}>
          {CHANNEL_LABELS[order.channel] || order.channel}
          {order.coupon_code && <span className="ml-1 font-mono text-violet-500">· {order.coupon_code}</span>}
        </div>
      </td>
      {showPayer && (
        <td className="py-3 px-4 align-top text-xs">
          <div className="font-mono font-semibold text-violet-500">{order.payer_anwesha_id || '—'}</div>
          <div className={`truncate max-w-[200px] ${festMuted(dark)}`} title={order.payer_email}>{order.payer_email}</div>
        </td>
      )}
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-medium">{summarizeItems(order)}</div>
        {order.channel === 'WORKSHOP' ? (
          <div className={`truncate max-w-[240px] ${festMuted(dark)}`} title={describeWorkshops(order)}>
            {describeWorkshops(order)}
          </div>
        ) : (
          <div className={festMuted(dark)}>{describeMembers(order)}</div>
        )}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-bold text-sm tabular-nums">{formatINR(order.total_amount)}</div>
        {order.discount_amount > 0 && (
          <div className={`tabular-nums ${festMuted(dark)}`}>
            {formatINR(order.gross_amount)} − {formatINR(order.discount_amount)}
          </div>
        )}
      </td>
      <td className="py-3 px-4 align-top">
        <div className="flex flex-wrap gap-1">
          <OrderStatusPill status={order.status} />
          {overdue && <StatusPill tone="rose" label="Overdue" />}
          {hasNotes && (
            <span title={order.refund_notes?.join('\n')} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500">
              <FiAlertTriangle size={12} /> Refund note
            </span>
          )}
        </div>
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {order.payment_method ? (
          <>
            <div className="font-semibold">{PAYMENT_METHOD_LABELS[order.payment_method]}</div>
            {order.payment_reference && (
              <div className={`font-mono truncate max-w-[160px] ${festMuted(dark)}`} title={order.payment_reference}>
                {order.payment_reference}
              </div>
            )}
            {order.paid_at && <div className={festMuted(dark)}>{formatIST(order.paid_at)}</div>}
          </>
        ) : (
          <span className={festMuted(dark)}>{order.status === 'PENDING_PAYMENT' && order.hold_expires_at ? `Hold until ${formatIST(order.hold_expires_at)}` : '—'}</span>
        )}
      </td>
      <td className="py-3 px-4 align-top">
        <FulfillmentPill state={order.fulfillment_state} title={order.fulfillment_error} />
        {Boolean(order.fulfillment_attempts) && (
          <div className={`text-[11px] mt-1 ${festMuted(dark)}`}>{order.fulfillment_attempts} attempt{order.fulfillment_attempts === 1 ? '' : 's'}</div>
        )}
      </td>
      <td className="py-3 px-4 align-top text-right" onClick={(event) => event.stopPropagation()}>
        <OrderActions order={order} dark={dark} canManage={canManage} onUpdated={onUpdated} />
      </td>
    </tr>
  );
}

export default function OrdersTable(props: OrdersTableProps) {
  const { orders, dark, showPayer } = props;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className={festTableHead(dark)}>
          <tr>
            <th className="py-3 px-4">Order</th>
            {showPayer && <th className="py-3 px-4">Payer</th>}
            <th className="py-3 px-4">Items</th>
            <th className="py-3 px-4">Amount</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4">Payment</th>
            <th className="py-3 px-4">Fulfilment</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className={festDivide(dark)}>
          {orders.map((order) => (
            <OrderRow key={order.order_id} {...props} order={order} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
