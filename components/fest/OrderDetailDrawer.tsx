'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { FiAlertTriangle, FiExternalLink, FiRefreshCw } from 'react-icons/fi';
import type { AdminFestOrder, FestOrderDetail } from '@/types/fest';
import { ACCOMMODATION_LABEL, CHANNEL_LABELS, GENDER_LABELS, PASS_LABEL, PAYMENT_METHOD_LABELS } from '@/lib/festConstants';
import { fetchFestOrder } from '@/lib/festService';
import { formatINR, formatIST, isOrderOverdue } from '@/lib/festFormat';
import { useFestResource } from '@/hooks/useFestResource';
import FestDrawer, { DrawerField as Field, DrawerSection as Section } from './FestDrawer';
import OrderActions from './OrderActions';
import { FulfillmentPill, MemberStatusPill, OrderStatusPill, StatusPill } from './StatusPill';
import { festInner, festMuted } from './styles';
import { WORKSHOP_MODE_LABELS } from './workshops/workshopUtils';

interface OrderDetailDrawerProps {
  orderId: string | null;
  dark: boolean;
  canManage: boolean;
  onClose: () => void;
  onUpdated: (order: AdminFestOrder) => void;
  paymentDueAt?: string;
}

function DrawerBody({ detail, dark, canManage, onUpdated, paymentDueAt }: { detail: FestOrderDetail; dark: boolean; canManage: boolean; onUpdated: (order: AdminFestOrder) => void; paymentDueAt?: string }) {
  const { order, payer } = detail;
  const members = detail.members || [];
  const people = order.people || [];
  const allocations = order.allocations || [];
  const memberName = (memberId?: string) =>
    members.find((member) => member.member_id === memberId)?.full_name || people.find((person) => person.anwesha_id === memberId)?.full_name;
  const overdue = isOrderOverdue(order, paymentDueAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <OrderStatusPill status={order.status} />
        {overdue && <StatusPill tone="rose" label="Overdue" />}
        <FulfillmentPill state={order.fulfillment_state} />
        <StatusPill tone="gray" label={CHANNEL_LABELS[order.channel] || order.channel} />
        {people.length > 0 && <StatusPill tone="gray" label={`Group of ${people.length}`} />}
      </div>

      {Boolean(order.refund_notes?.length) && (
        <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-500 space-y-1">
          <p className="flex items-center gap-2 text-xs font-semibold">
            <FiAlertTriangle size={14} /> Refund notes
          </p>
          <ul className="list-disc pl-5 text-sm space-y-0.5">
            {order.refund_notes?.map((note, index) => <li key={index}>{note}</li>)}
          </ul>
        </div>
      )}

      {(order.fulfillment_error || order.release_error) && (
        <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs space-y-1 break-words">
          {order.fulfillment_error && <p><strong>Fulfilment error:</strong> {order.fulfillment_error}</p>}
          {order.release_error && <p><strong>Release error:</strong> {order.release_error}</p>}
        </div>
      )}

      <OrderActions order={order} dark={dark} canManage={canManage} onUpdated={onUpdated} layout="row" />

      <Section title="Amounts">
        <div className={`p-4 grid grid-cols-3 gap-3 ${festInner(dark)}`}>
          <Field dark={dark} label="Gross" value={formatINR(order.gross_amount)} />
          <Field dark={dark} label="Discount" value={order.discount_amount ? `− ${formatINR(order.discount_amount)}` : formatINR(0)} />
          <Field dark={dark} label="Total" value={<span className="font-semibold">{formatINR(order.total_amount)}</span>} />
          <Field dark={dark} label="Coupon" value={order.coupon_code} mono />
          <Field dark={dark} label="Method" value={order.payment_method ? PAYMENT_METHOD_LABELS[order.payment_method] : undefined} />
          <Field dark={dark} label="Reference" value={order.payment_reference} mono />
          <Field dark={dark} label="Paid at" value={order.paid_at ? formatIST(order.paid_at) : undefined} />
          <Field dark={dark} label="Marked paid by" value={order.marked_paid_by} mono />
          <Field dark={dark} label="Hold expires" value={order.hold_expires_at ? formatIST(order.hold_expires_at) : undefined} />
        </div>
      </Section>

      <Section title="Payer">
        <div className={`p-4 grid grid-cols-2 gap-3 ${festInner(dark)}`}>
          <Field dark={dark} label="Name" value={payer?.full_name} />
          <Field dark={dark} label="Anwesha ID" value={payer?.anwesha_id || order.payer_anwesha_id} mono />
          <Field dark={dark} label="Email" value={payer?.email_id || order.payer_email} />
          <Field dark={dark} label="Phone" value={payer?.phone_number} />
        </div>
        {order.form_id && (
          <Link href={`/admin/forms/${encodeURIComponent(order.form_id)}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink hover:underline">
            <FiExternalLink size={12} /> Open registration form {order.form_id}
          </Link>
        )}
      </Section>

      <Section title={`Items (${order.items.length})`}>
        <div className={`divide-y divide-line ${festInner(dark)}`}>
          {order.items.map((item, index) => (
            <div key={index} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{item.label}</p>
                <p className={`text-xs ${festMuted(dark)}`}>
                  {[
                    item.gender && GENDER_LABELS[item.gender],
                    item.workshop_mode && `${WORKSHOP_MODE_LABELS[item.workshop_mode]} mode`,
                    memberName(item.member_id)
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                {item.kind === 'WORKSHOP' && item.workshop_id && (
                  <Link
                    href={`/admin/fest/workshops/${encodeURIComponent(item.workshop_id)}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent-ink hover:underline"
                  >
                    <FiExternalLink size={11} /> Workshop registrations
                  </Link>
                )}
              </div>
              <span className="font-semibold tabular-nums shrink-0">{formatINR(item.amount)}</span>
            </div>
          ))}
        </div>
      </Section>

      {allocations.length > 0 && (
        <Section title="Room allocations">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {allocations.map((allocation, index) => (
              <div key={`${allocation.room_number}-${index}`} className={`p-3 text-xs ${festInner(dark)}`}>
                <p className="text-sm font-semibold">Room {allocation.room_number}</p>
                <p className={festMuted(dark)}>
                  {GENDER_LABELS[allocation.gender]}, {allocation.beneficiary_ids.length} bed{allocation.beneficiary_ids.length === 1 ? '' : 's'}
                </p>
                <p className="mt-1">{allocation.beneficiary_ids.map((id) => memberName(id) || id).join(', ')}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {people.length > 0 && (
        <Section title={`People in this group (${people.length})`}>
          <ul className={`divide-y divide-line ${festInner(dark)}`}>
            {people.map((person) => (
              <li key={person.anwesha_id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium truncate">{person.full_name}</p>
                  <p className={`text-xs truncate ${festMuted(dark)}`}>{person.email_id}</p>
                  <p className={`font-mono text-xs truncate ${festMuted(dark)}`}>{person.anwesha_id}</p>
                </div>
                {person.anwesha_id === order.payer_anwesha_id && <StatusPill tone="gray" label="Payer" />}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {members.length > 0 && (
        <Section title={`Members (${members.length})`}>
          <div className={`divide-y divide-line ${festInner(dark)}`}>
            {members.map((member) => (
              <div key={member.member_id} className="px-4 py-2.5 text-sm flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{member.full_name}</p>
                  <p className={`text-xs truncate ${festMuted(dark)}`}>
                    {member.email_id}
                    {member.pass_tier ? `, ${PASS_LABEL}` : ''}
                    {member.accommodation ? `, ${ACCOMMODATION_LABEL}` : ''}
                    {member.anwesha_id ? `, ${member.anwesha_id}` : ''}
                  </p>
                </div>
                <MemberStatusPill status={member.status} />
              </div>
            ))}
          </div>
        </Section>
      )}

      <p className={`text-xs ${festMuted(dark)}`}>
        Created {formatIST(order.created_at)}, updated {formatIST(order.updated_at)}
        {order.fulfillment_attempts ? `, ${order.fulfillment_attempts} fulfilment attempt(s)` : ''}
      </p>
    </div>
  );
}

function DrawerPanel({ orderId, dark, canManage, onClose, onUpdated, paymentDueAt }: OrderDetailDrawerProps & { orderId: string }) {
  const loader = useCallback(() => fetchFestOrder(orderId), [orderId]);
  const { data: detail, loading, error, reload, setData } = useFestResource<FestOrderDetail>(loader, true, 'Failed to load order');

  const handleUpdated = (order: AdminFestOrder) => {
    setData((current) => (current ? { ...current, order } : current));
    onUpdated(order);
    reload();
  };

  return (
    <FestDrawer dark={dark} title="Order details" subtitle={orderId} ariaLabel="Order details" onClose={onClose} onRefresh={reload} refreshing={loading}>
      {loading && !detail ? (
        <div className="py-20 text-center">
          <FiRefreshCw className="animate-spin mx-auto mb-3 text-accent-ink" size={28} />
          <p className={`text-sm ${festMuted(dark)}`}>Loading order</p>
        </div>
      ) : error && !detail ? (
        <div className="py-16 text-center space-y-3">
          <FiAlertTriangle className="mx-auto text-rose-500" size={28} />
          <p className="text-sm">{error}</p>
          <button type="button" onClick={reload} className="text-xs font-semibold text-accent-ink hover:underline">
            Try again
          </button>
        </div>
      ) : detail ? (
        <DrawerBody detail={detail} dark={dark} canManage={canManage} onUpdated={handleUpdated} paymentDueAt={paymentDueAt} />
      ) : null}
    </FestDrawer>
  );
}

export default function OrderDetailDrawer(props: OrderDetailDrawerProps) {
  if (!props.orderId) return null;
  return <DrawerPanel key={props.orderId} {...props} orderId={props.orderId} />;
}
