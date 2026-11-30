'use client';

import React, { useCallback, useEffect } from 'react';
import Link from 'next/link';
import { FiAlertTriangle, FiExternalLink, FiRefreshCw, FiX } from 'react-icons/fi';
import type { AdminFestOrder, FestOrderDetail } from '@/types/fest';
import { ACCOMMODATION_LABELS, CHANNEL_LABELS, GENDER_LABELS, PASS_TIER_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/festConstants';
import { fetchFestOrder } from '@/lib/festService';
import { formatINR, formatIST, isOrderOverdue } from '@/lib/festFormat';
import { useFestResource } from '@/hooks/useFestResource';
import OrderActions from './OrderActions';
import { FulfillmentPill, MemberStatusPill, OrderStatusPill, StatusPill } from './StatusPill';
import { festInner, festMuted } from './styles';

interface OrderDetailDrawerProps {
  orderId: string | null;
  dark: boolean;
  canManage: boolean;
  onClose: () => void;
  onUpdated: (order: AdminFestOrder) => void;
  paymentDueAt?: string;
}

function Field({ label, value, dark, mono }: { label: string; value: React.ReactNode; dark: boolean; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <p className={`text-[11px] font-semibold uppercase tracking-wider ${festMuted(dark)}`}>{label}</p>
      <div className={`text-sm font-medium break-words ${mono ? 'font-mono text-xs' : ''}`}>{value || '—'}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-violet-500">{title}</h3>
      {children}
    </section>
  );
}

function DrawerBody({ detail, dark, canManage, onUpdated, paymentDueAt }: { detail: FestOrderDetail; dark: boolean; canManage: boolean; onUpdated: (order: AdminFestOrder) => void; paymentDueAt?: string }) {
  const { order, payer, members } = detail;
  const memberName = (memberId?: string) => members.find((member) => member.member_id === memberId)?.full_name;
  const overdue = isOrderOverdue(order, paymentDueAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <OrderStatusPill status={order.status} />
        {overdue && <StatusPill tone="rose" label="Overdue" />}
        <FulfillmentPill state={order.fulfillment_state} />
        <StatusPill tone="gray" label={CHANNEL_LABELS[order.channel] || order.channel} />
      </div>

      {Boolean(order.refund_notes?.length) && (
        <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 space-y-1">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <FiAlertTriangle size={14} /> Refund notes
          </p>
          <ul className="list-disc pl-5 text-sm space-y-0.5">
            {order.refund_notes?.map((note, index) => <li key={index}>{note}</li>)}
          </ul>
        </div>
      )}

      {(order.fulfillment_error || order.release_error) && (
        <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs space-y-1 break-words">
          {order.fulfillment_error && <p><strong>Fulfilment error:</strong> {order.fulfillment_error}</p>}
          {order.release_error && <p><strong>Release error:</strong> {order.release_error}</p>}
        </div>
      )}

      <OrderActions order={order} dark={dark} canManage={canManage} onUpdated={onUpdated} layout="row" />

      <Section title="Amounts">
        <div className={`p-4 grid grid-cols-3 gap-3 ${festInner(dark)}`}>
          <Field dark={dark} label="Gross" value={formatINR(order.gross_amount)} />
          <Field dark={dark} label="Discount" value={order.discount_amount ? `− ${formatINR(order.discount_amount)}` : formatINR(0)} />
          <Field dark={dark} label="Total" value={<span className="font-bold">{formatINR(order.total_amount)}</span>} />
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
          <Link href={`/admin/forms/${encodeURIComponent(order.form_id)}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-500 hover:underline">
            <FiExternalLink size={12} /> Open registration form {order.form_id}
          </Link>
        )}
      </Section>

      <Section title={`Items (${order.items.length})`}>
        <div className={`divide-y ${dark ? 'divide-gray-700/60' : 'divide-gray-200'} ${festInner(dark)}`}>
          {order.items.map((item, index) => (
            <div key={index} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{item.label}</p>
                <p className={`text-[11px] ${festMuted(dark)}`}>
                  {[
                    item.pass_tier && PASS_TIER_LABELS[item.pass_tier],
                    item.accommodation_variant && `${ACCOMMODATION_LABELS[item.accommodation_variant]} bed`,
                    item.gender && GENDER_LABELS[item.gender],
                    memberName(item.member_id)
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <span className="font-semibold tabular-nums shrink-0">{formatINR(item.amount)}</span>
            </div>
          ))}
        </div>
      </Section>

      {order.allocations.length > 0 && (
        <Section title="Room allocations">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {order.allocations.map((allocation, index) => (
              <div key={`${allocation.room_number}-${index}`} className={`p-3 text-xs ${festInner(dark)}`}>
                <p className="text-sm font-bold">Room {allocation.room_number}</p>
                <p className={festMuted(dark)}>
                  {ACCOMMODATION_LABELS[allocation.variant]} · {GENDER_LABELS[allocation.gender]} · {allocation.beneficiary_ids.length} bed{allocation.beneficiary_ids.length === 1 ? '' : 's'}
                </p>
                <p className="mt-1">{allocation.beneficiary_ids.map((id) => memberName(id) || id).join(', ')}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {members.length > 0 && (
        <Section title={`Members (${members.length})`}>
          <div className={`divide-y ${dark ? 'divide-gray-700/60' : 'divide-gray-200'} ${festInner(dark)}`}>
            {members.map((member) => (
              <div key={member.member_id} className="px-4 py-2.5 text-sm flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{member.full_name}</p>
                  <p className={`text-[11px] truncate ${festMuted(dark)}`}>
                    {member.email_id} · {PASS_TIER_LABELS[member.pass_tier]}
                    {member.accommodation_variant ? ` · ${ACCOMMODATION_LABELS[member.accommodation_variant]} bed` : ''}
                    {member.anwesha_id ? ` · ${member.anwesha_id}` : ''}
                  </p>
                </div>
                <MemberStatusPill status={member.status} />
              </div>
            ))}
          </div>
        </Section>
      )}

      <p className={`text-[11px] ${festMuted(dark)}`}>
        Created {formatIST(order.created_at)} · Updated {formatIST(order.updated_at)}
        {order.fulfillment_attempts ? ` · ${order.fulfillment_attempts} fulfilment attempt(s)` : ''}
      </p>
    </div>
  );
}

function DrawerPanel({ orderId, dark, canManage, onClose, onUpdated, paymentDueAt }: OrderDetailDrawerProps & { orderId: string }) {
  const loader = useCallback(() => fetchFestOrder(orderId), [orderId]);
  const { data: detail, loading, error, reload, setData } = useFestResource<FestOrderDetail>(loader, true, 'Failed to load order');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleUpdated = (order: AdminFestOrder) => {
    setData((current) => (current ? { ...current, order } : current));
    onUpdated(order);
    reload();
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Order details"
        className={`fixed top-0 right-0 h-full w-full max-w-xl z-[60] shadow-2xl flex flex-col ${
          dark ? 'bg-gray-900 border-l border-gray-800 text-white' : 'bg-white border-l border-gray-200 text-gray-900'
        }`}
      >
        <header className={`flex items-center justify-between gap-3 px-6 py-4 border-b ${dark ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="min-w-0">
            <h2 className="text-lg font-bold">Order details</h2>
            <p className={`text-xs font-mono truncate ${festMuted(dark)}`}>{orderId}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={reload}
              title="Refresh"
              className={`p-2 rounded-full cursor-pointer ${dark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close"
              className={`p-2 rounded-full cursor-pointer ${dark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              <FiX size={20} />
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6">
          {loading && !detail ? (
            <div className="py-20 text-center">
              <FiRefreshCw className="animate-spin mx-auto mb-3 text-violet-500" size={28} />
              <p className={`text-sm ${festMuted(dark)}`}>Loading order…</p>
            </div>
          ) : error && !detail ? (
            <div className="py-16 text-center space-y-3">
              <FiAlertTriangle className="mx-auto text-rose-500" size={28} />
              <p className="text-sm">{error}</p>
              <button type="button" onClick={reload} className="text-xs font-semibold text-violet-500 hover:underline cursor-pointer">
                Try again
              </button>
            </div>
          ) : detail ? (
            <DrawerBody detail={detail} dark={dark} canManage={canManage} onUpdated={handleUpdated} paymentDueAt={paymentDueAt} />
          ) : null}
        </div>
      </aside>
    </>
  );
}

export default function OrderDetailDrawer(props: OrderDetailDrawerProps) {
  if (!props.orderId) return null;
  return <DrawerPanel key={props.orderId} {...props} orderId={props.orderId} />;
}
