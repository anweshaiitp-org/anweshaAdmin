'use client';

import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiRotateCw, FiXCircle } from 'react-icons/fi';
import type { AdminFestOrder } from '@/types/fest';
import { CANCELLABLE_STATUSES, MARK_PAID_STATUSES } from '@/lib/festConstants';
import { cancelFestOrder, markFestOrderPaid, retryFestOrderFulfillment } from '@/lib/festService';
import { errorMessage, formatINR, isFulfilmentRetryable } from '@/lib/festFormat';
import ConfirmDialog from './ConfirmDialog';
import { festInput, festLabel, festMuted } from './styles';

type Action = 'markPaid' | 'cancel' | 'retry';

interface OrderActionsProps {
  order: AdminFestOrder;
  dark: boolean;
  canManage: boolean;
  onUpdated: (order: AdminFestOrder) => void;
  layout?: 'row' | 'stack';
}

const BUTTON = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap';

export default function OrderActions({ order, dark, canManage, onUpdated, layout = 'row' }: OrderActionsProps) {
  const [action, setAction] = useState<Action | null>(null);
  const [reference, setReference] = useState('');
  const [received, setReceived] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = useCallback(() => {
    if (busy) return;
    setAction(null);
    setReference('');
    setReceived(null);
  }, [busy]);

  if (!canManage) return null;

  const canMarkPaid = MARK_PAID_STATUSES.includes(order.status);
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const canRetry = isFulfilmentRetryable(order);

  if (!canMarkPaid && !canCancel && !canRetry) return null;

  // A contingent may have agreed on another amount than the normal price
  const openAmount = order.channel === 'CONTINGENT' && order.status === 'PAY_LATER';
  const amount = openAmount && received !== null ? Number(received) : order.total_amount;
  const amountWrong = !(amount > 0) && openAmount;

  const run = async () => {
    if (!action) return;
    setBusy(true);
    try {
      if (action === 'markPaid') {
        const res = await markFestOrderPaid(order.order_id, reference.trim(), openAmount ? amount : undefined);
        onUpdated(res.order);
        if (res.result === 'PAID') toast.success('Order marked as paid');
        else if (res.result === 'REFUND_REQUIRED') toast.error('Payment recorded, but the booking could not be restored. The order now needs a refund.', { duration: 7000 });
        else toast.error('Payment recorded with an amount mismatch. Check the refund notes.', { duration: 7000 });
      } else if (action === 'cancel') {
        const res = await cancelFestOrder(order.order_id);
        onUpdated(res.order);
        toast.success('Order cancelled');
      } else {
        const res = await retryFestOrderFulfillment(order.order_id);
        onUpdated(res.order);
        toast.success('Fulfilment queued again');
      }
      setAction(null);
      setReference('');
      setReceived(null);
    } catch (error) {
      toast.error(errorMessage(error, 'Action failed'));
    } finally {
      setBusy(false);
    }
  };

  const released = order.status === 'EXPIRED' || order.status === 'CANCELLED';

  return (
    <>
      <div className={layout === 'row' ? 'flex flex-wrap items-center justify-end gap-1.5' : 'flex flex-col gap-2'}>
        {canMarkPaid && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setAction('markPaid');
            }}
            className={`${BUTTON} bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20`}
          >
            <FiCheckCircle size={13} /> Mark paid offline
          </button>
        )}
        {canRetry && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setAction('retry');
            }}
            className={`${BUTTON} bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20`}
          >
            <FiRotateCw size={13} /> Retry fulfilment
          </button>
        )}
        {canCancel && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setAction('cancel');
            }}
            className={`${BUTTON} bg-rose-500/10 border-rose-500/30 text-rose-500 hover:bg-rose-500/20`}
          >
            <FiXCircle size={13} /> Cancel
          </button>
        )}
      </div>

      <div onClick={(event) => event.stopPropagation()}>
        <ConfirmDialog
          open={action === 'markPaid'}
          dark={dark}
          title="Mark order as paid offline"
          confirmLabel="Mark as paid"
          busy={busy}
          confirmDisabled={reference.trim().length < 3 || amountWrong}
          onConfirm={run}
          onCancel={close}
          message={
            <>
              Record an offline payment of <strong>{formatINR(amount || 0)}</strong> for order{' '}
              <span className="font-mono">{order.order_id}</span>. Passes and beds are issued once fulfilment completes.
              {released && (
                <span className="block mt-2 text-amber-500">
                  This order was already released. Beds and the coupon are re-acquired if still available, otherwise the order is flagged for refund.
                </span>
              )}
            </>
          }
        >
          {openAmount && (
            <div className="mb-3">
              <label htmlFor="received-amount" className={`${festLabel} needed`}>Amount received (₹)</label>
              <input aria-required
                id="received-amount"
                type="number"
                min={1}
                step="0.01"
                value={received ?? String(order.total_amount)}
                onChange={(event) => setReceived(event.target.value)}
                className={festInput(dark)}
              />
              <p className={`text-xs mt-1 ${festMuted(dark)}`}>Normal price: {formatINR(order.total_amount)}. What you enter becomes the full price, shared equally by the members of this order.</p>
            </div>
          )}
          <label className={`${festLabel} needed`}>Payment reference</label>
          <input aria-required
            autoFocus
            value={reference}
            maxLength={120}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Receipt number, UPI or bank transaction ID"
            className={festInput(dark)}
          />
          <p className={`text-xs mt-1 ${festMuted(dark)}`}>At least 3 characters.</p>
        </ConfirmDialog>

        <ConfirmDialog
          open={action === 'cancel'}
          dark={dark}
          tone="danger"
          title="Cancel this order?"
          confirmLabel="Cancel order"
          busy={busy}
          onConfirm={run}
          onCancel={close}
          message={
            order.status === 'PAY_LATER'
              ? 'The members on this pay-later order are cancelled, their payment-due passes are withdrawn, their beds are released and the form seats are freed. This cannot be undone.'
              : 'The unpaid checkout is cancelled. Held beds and the coupon are released and members return to draft.'
          }
        />

        <ConfirmDialog
          open={action === 'retry'}
          dark={dark}
          title="Retry fulfilment?"
          confirmLabel="Retry now"
          busy={busy}
          onConfirm={run}
          onCancel={close}
          message={
            <>
              Re-runs account creation, pass issue, event registration and emails for this order.
              {order.fulfillment_error && <span className="block mt-2 text-rose-500 text-xs font-mono break-words">Last error: {order.fulfillment_error}</span>}
            </>
          }
        />
      </div>
    </>
  );
}
