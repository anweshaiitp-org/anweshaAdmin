'use client';

import React, { useCallback, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiArrowRight, FiCheckCircle, FiExternalLink, FiRefreshCw, FiXCircle } from 'react-icons/fi';
import type { ConfirmExternalPaymentPayload, ExternalPaymentDetail } from '@/types/externalPayments';
import { useFestResource } from '@/hooks/useFestResource';
import { ExternalPaymentApiError, confirmExternalPayment, fetchExternalPayment, rejectExternalPayment } from '@/lib/externalPaymentService';
import { CHANNEL_LABELS } from '@/lib/festConstants';
import { errorMessage, formatINR, formatIST } from '@/lib/festFormat';
import { PAYMENT_CATEGORY_LABELS } from '@/lib/paymentLinks';
import FestDrawer, { DrawerField as Field, DrawerSection as Section } from '@/components/fest/FestDrawer';
import { OrderStatusPill, StatusPill } from '@/components/fest/StatusPill';
import { festInner, festMuted, festPrimaryButton } from '@/components/fest/styles';
import ConfirmPaymentDialog from './ConfirmPaymentDialog';
import CopyValue from './CopyValue';
import RejectPaymentDialog from './RejectPaymentDialog';
import VerificationPill from './VerificationPill';
import { DOMAIN_LABELS, canConfirm, canReject, isClosed, outcomeInfo, type OutcomeInfo } from './verificationUtils';

interface ExternalPaymentDrawerProps {
  paymentId: string | null;
  dark: boolean;
  onClose: () => void;
  onChanged: () => void;
}

type Dialog = 'confirm' | 'reject' | null;

const STALE_CODES = ['ALREADY_CONFIRMED', 'PAYMENT_CLOSED', 'NOT_SUBMITTED'];

const linkClass = 'text-violet-500 hover:underline break-all';

const dangerButton =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/40 text-sm font-bold text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

function OutcomeBanner({ notice }: { notice: OutcomeInfo }) {
  const Icon = notice.attention ? FiAlertTriangle : FiCheckCircle;
  return (
    <div
      role={notice.attention ? 'alert' : 'status'}
      className={`p-4 rounded-xl border space-y-1.5 ${
        notice.attention ? 'border-rose-500/40 bg-rose-500/10 text-rose-500' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
      }`}
    >
      <p className="flex items-center gap-2 text-sm font-bold">
        <Icon size={16} className="shrink-0" /> {notice.title}
      </p>
      <p className="text-xs leading-relaxed">{notice.detail}</p>
      {notice.link && (
        <Link href={notice.link.href} className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-2">
          {notice.link.label} <FiArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

function Screenshot({ url, hasScreenshot, dark }: { url: string | null; hasScreenshot: boolean; dark: boolean }) {
  const muted = festMuted(dark);
  if (!url) {
    return <p className={`text-xs ${muted}`}>{hasScreenshot ? 'The screenshot could not be loaded. Refresh to try again.' : 'No screenshot attached.'}</p>;
  }
  return (
    <div className="space-y-1.5">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title="Open full size in a new tab"
        className={`relative block w-full h-96 rounded-xl overflow-hidden border ${dark ? 'border-gray-700 bg-gray-950' : 'border-gray-200 bg-gray-100'}`}
      >
        <Image src={url} alt="Payment screenshot submitted by the payer" fill unoptimized sizes="(max-width: 640px) 100vw, 560px" className="object-contain" />
      </a>
      <p className={`text-[11px] ${muted}`}>Click to open full size. The image link expires after 15 minutes; refresh if it stops loading.</p>
    </div>
  );
}

function DrawerBody({
  detail,
  dark,
  notice,
  busy,
  onConfirm,
  onReject
}: {
  detail: ExternalPaymentDetail;
  dark: boolean;
  notice: OutcomeInfo | null;
  busy: boolean;
  onConfirm: () => void;
  onReject: () => void;
}) {
  const { payment, booking } = detail;
  const payer = payment.payer;
  const muted = festMuted(dark);
  const confirmable = canConfirm(payment);
  const rejectable = canReject(payment);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <VerificationPill payment={payment} />
        <StatusPill tone="gray" label={DOMAIN_LABELS[payment.domain] || payment.domain} />
        {payment.category && <StatusPill tone="violet" label={PAYMENT_CATEGORY_LABELS[payment.category] || payment.category} />}
      </div>

      {notice && <OutcomeBanner notice={notice} />}

      {payment.verification_status === 'REJECTED' && payment.rejection_reason && (
        <div className={`p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs space-y-1 break-words ${dark ? 'text-amber-400' : 'text-amber-600'}`}>
          <p className="font-bold uppercase tracking-wider">Rejection reason sent to the payer</p>
          <p className="text-sm whitespace-pre-wrap">{payment.rejection_reason}</p>
        </div>
      )}

      {(confirmable || rejectable) && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {confirmable && (
              <button type="button" onClick={onConfirm} disabled={busy} className={festPrimaryButton}>
                <FiCheckCircle size={15} /> Confirm payment
              </button>
            )}
            {rejectable && (
              <button type="button" onClick={onReject} disabled={busy} className={dangerButton}>
                <FiXCircle size={15} /> Reject
              </button>
            )}
          </div>
          {payment.verification_status !== 'SUBMITTED' && (
            <p className={`text-[11px] ${muted}`}>
              {payment.verification_status === 'REJECTED'
                ? 'Already rejected. Confirm only if the payer has since shown you a valid Razorpay payment.'
                : 'The payer has not submitted a payment ID yet. Confirm only if you found their payment on Razorpay.'}
            </p>
          )}
        </div>
      )}

      {isClosed(payment) && (
        <p className={`text-xs ${muted}`}>This payment is closed. The payer has to start the checkout again.</p>
      )}

      <Section title="Proof from the payer">
        <div className={`p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 ${festInner(dark)}`}>
          <Field dark={dark} label="Razorpay payment ID" value={<CopyValue value={payment.external_payment_id} label="Razorpay ID" dark={dark} fallback="Not submitted" />} />
          <Field dark={dark} label="Submitted" value={payment.submitted_at ? formatIST(payment.submitted_at) : undefined} />
          <div className="sm:col-span-2">
            <Field dark={dark} label="Payer note" value={payment.payer_note ? <span className="whitespace-pre-wrap">{payment.payer_note}</span> : undefined} />
          </div>
        </div>
        <Screenshot url={detail.screenshot_url} hasScreenshot={payment.has_screenshot} dark={dark} />
      </Section>

      <Section title="Payer">
        <div className={`p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 ${festInner(dark)}`}>
          <Field dark={dark} label="Name" value={payer?.full_name} />
          <Field dark={dark} label="Anwesha ID" value={payer?.anwesha_id} mono />
          <Field dark={dark} label="Email" value={payer?.email_id ? <a href={`mailto:${payer.email_id}`} className={linkClass}>{payer.email_id}</a> : undefined} />
          <Field dark={dark} label="Phone" value={payer?.phone_number ? <a href={`tel:${payer.phone_number}`} className={linkClass}>{payer.phone_number}</a> : undefined} />
          <Field dark={dark} label="User ID" value={payment.user_id} mono />
        </div>
      </Section>

      <Section title="Payment">
        <div className={`p-4 grid grid-cols-2 gap-3 ${festInner(dark)}`}>
          <Field dark={dark} label="Amount due" value={<span className="font-bold">{formatINR(payment.amount)}</span>} />
          <Field dark={dark} label="Amount received" value={typeof payment.amount_paid === 'number' ? formatINR(payment.amount_paid) : undefined} />
          <Field dark={dark} label="For" value={payment.label} />
          <Field dark={dark} label="Type" value={DOMAIN_LABELS[payment.domain] || payment.domain} />
          <Field dark={dark} label="Payment ID" value={<CopyValue value={payment.payment_id} label="Payment ID" dark={dark} />} />
          <Field dark={dark} label="Reference" value={payment.reference_id} mono />
          {payment.team_id && <Field dark={dark} label="Team" value={payment.team_id} mono />}
          <Field dark={dark} label="Started" value={formatIST(payment.created_at)} />
          <Field dark={dark} label="Verified" value={payment.verified_at ? formatIST(payment.verified_at) : undefined} />
          <Field dark={dark} label="Verified by" value={payment.verified_by} mono />
          <div className="col-span-2">
            <Field
              dark={dark}
              label="Razorpay page"
              value={
                payment.payment_url ? (
                  <a href={payment.payment_url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 ${linkClass}`}>
                    {payment.payment_url} <FiExternalLink size={12} className="shrink-0" />
                  </a>
                ) : undefined
              }
            />
          </div>
          {payment.instructions && (
            <div className="col-span-2">
              <Field dark={dark} label="Instructions shown to the payer" value={<span className="whitespace-pre-wrap font-normal">{payment.instructions}</span>} />
            </div>
          )}
        </div>
      </Section>

      {booking && (
        <Section title="Booking">
          <div className={`p-4 grid grid-cols-2 gap-3 ${festInner(dark)}`}>
            <Field dark={dark} label="Order" value={booking.order_id} mono />
            <Field dark={dark} label="Status" value={<OrderStatusPill status={booking.status} />} />
            <Field dark={dark} label="Channel" value={CHANNEL_LABELS[booking.channel] || booking.channel} />
            <Field dark={dark} label="Total" value={<span className="font-bold">{formatINR(booking.total_amount)}</span>} />
            <Field dark={dark} label="Held until" value={booking.hold_expires_at ? formatIST(booking.hold_expires_at) : undefined} />
          </div>
          {booking.items.length > 0 && (
            <div className={`divide-y ${dark ? 'divide-gray-700/60' : 'divide-gray-200'} ${festInner(dark)}`}>
              {booking.items.map((item, index) => (
                <div key={`${item.kind}-${index}`} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{item.label}</p>
                    <p className={`text-[11px] ${muted}`}>{item.kind.replace(/_/g, ' ').toLowerCase()}</p>
                  </div>
                  <span className="font-semibold tabular-nums shrink-0">{formatINR(item.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

function DrawerPanel({ paymentId, dark, onClose, onChanged }: ExternalPaymentDrawerProps & { paymentId: string }) {
  const loader = useCallback(() => fetchExternalPayment(paymentId), [paymentId]);
  const { data: detail, loading, error, reload, setData } = useFestResource<ExternalPaymentDetail>(loader, true, 'Failed to load the payment');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<OutcomeInfo | null>(null);

  const closeDialog = useCallback(() => {
    if (!busy) setDialog(null);
  }, [busy]);

  const handleStale = (failure: unknown) => {
    if (failure instanceof ExternalPaymentApiError && failure.code && STALE_CODES.includes(failure.code)) {
      setDialog(null);
      reload();
      onChanged();
    }
  };

  const confirm = async (payload: ConfirmExternalPaymentPayload) => {
    setBusy(true);
    try {
      const res = await confirmExternalPayment(paymentId, payload);
      const info = outcomeInfo(res.outcome);
      setData((current) => (current ? { ...current, payment: res.payment } : current));
      setNotice(info);
      setDialog(null);
      reload();
      if (info.attention) toast.error(info.title);
      else toast.success(info.title);
      onChanged();
    } catch (failure) {
      if (failure instanceof ExternalPaymentApiError && failure.code === 'APPLY_FAILED') {
        setNotice({ attention: true, title: 'Payment recorded, registration not updated', detail: failure.message });
        setDialog(null);
        reload();
        onChanged();
      } else {
        toast.error(errorMessage(failure, 'Failed to confirm the payment'));
        handleStale(failure);
      }
    } finally {
      setBusy(false);
    }
  };

  const reject = async (reason: string) => {
    setBusy(true);
    try {
      const res = await rejectExternalPayment(paymentId, reason);
      setData((current) => (current ? { ...current, payment: res.payment } : current));
      setNotice(null);
      setDialog(null);
      reload();
      toast.success('Payment rejected. The payer has been emailed.');
      onChanged();
    } catch (failure) {
      toast.error(errorMessage(failure, 'Failed to reject the payment'));
      handleStale(failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FestDrawer
      dark={dark}
      title={detail?.payment.payer?.full_name || 'Payment verification'}
      subtitle={paymentId}
      ariaLabel="Payment verification"
      onClose={onClose}
      onRefresh={reload}
      refreshing={loading}
    >
      {loading && !detail ? (
        <div className="py-20 text-center">
          <FiRefreshCw className="animate-spin mx-auto mb-3 text-violet-500" size={28} />
          <p className={`text-sm ${festMuted(dark)}`}>Loading payment…</p>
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
        <>
          <DrawerBody
            detail={detail}
            dark={dark}
            notice={notice}
            busy={busy}
            onConfirm={() => setDialog('confirm')}
            onReject={() => setDialog('reject')}
          />
          {dialog === 'confirm' && (
            <ConfirmPaymentDialog payment={detail.payment} dark={dark} busy={busy} onConfirm={(payload) => void confirm(payload)} onCancel={closeDialog} />
          )}
          {dialog === 'reject' && (
            <RejectPaymentDialog payment={detail.payment} dark={dark} busy={busy} onReject={(reason) => void reject(reason)} onCancel={closeDialog} />
          )}
        </>
      ) : null}
    </FestDrawer>
  );
}

export default function ExternalPaymentDrawer(props: ExternalPaymentDrawerProps) {
  if (!props.paymentId) return null;
  return <DrawerPanel key={props.paymentId} {...props} paymentId={props.paymentId} />;
}
