'use client';

import React from 'react';
import { FiChevronRight, FiImage, FiMessageSquare } from 'react-icons/fi';
import type { AdminExternalPayment } from '@/types/externalPayments';
import { formatINR, formatIST } from '@/lib/festFormat';
import { festDivide, festMuted, festRowHover, festTableHead } from '@/components/fest/styles';
import CopyValue from './CopyValue';
import VerificationPill from './VerificationPill';
import { DOMAIN_LABELS } from './verificationUtils';

interface ExternalPaymentsTableProps {
  payments: AdminExternalPayment[];
  dark: boolean;
  onOpen: (payment: AdminExternalPayment) => void;
}

const openOnEnter = (payment: AdminExternalPayment, onOpen: (payment: AdminExternalPayment) => void) => (event: React.KeyboardEvent) => {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    onOpen(payment);
  }
};

function ProofHints({ payment, dark }: { payment: AdminExternalPayment; dark: boolean }) {
  if (!payment.has_screenshot && !payment.payer_note) return null;
  return (
    <span className={`inline-flex items-center gap-2 text-[11px] ${festMuted(dark)}`}>
      {payment.has_screenshot && (
        <span className="inline-flex items-center gap-1" title="Screenshot attached">
          <FiImage size={11} /> Screenshot
        </span>
      )}
      {payment.payer_note && (
        <span className="inline-flex items-center gap-1" title={payment.payer_note}>
          <FiMessageSquare size={11} /> Note
        </span>
      )}
    </span>
  );
}

function ActivityTime({ payment }: { payment: AdminExternalPayment }) {
  if (payment.submitted_at) return <>{formatIST(payment.submitted_at)}</>;
  return <span title="No payment ID submitted yet">Started {formatIST(payment.created_at)}</span>;
}

function PaymentRow({ payment, dark, onOpen }: { payment: AdminExternalPayment; dark: boolean; onOpen: (payment: AdminExternalPayment) => void }) {
  const muted = festMuted(dark);
  return (
    <tr
      tabIndex={0}
      onClick={() => onOpen(payment)}
      onKeyDown={openOnEnter(payment, onOpen)}
      className={`cursor-pointer transition-colors outline-none focus-visible:bg-violet-500/10 ${festRowHover(dark)}`}
    >
      <td className="py-3 px-4 align-top">
        <div className={`text-sm ${payment.verification_status === 'SUBMITTED' ? 'font-bold' : 'font-semibold'}`}>{payment.payer?.full_name || 'Unknown payer'}</div>
        <div className={`text-[11px] font-mono ${muted}`}>{payment.payer?.anwesha_id || payment.user_id}</div>
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="truncate max-w-[220px]" title={payment.payer?.email_id}>{payment.payer?.email_id || '—'}</div>
        <div className={`font-mono ${muted}`}>{payment.payer?.phone_number || '—'}</div>
      </td>
      <td className="py-3 px-4 align-top">
        <div className="text-sm font-medium">{payment.label}</div>
        <div className={`text-[11px] ${muted}`}>
          {DOMAIN_LABELS[payment.domain] || payment.domain} · <span className="font-mono">{payment.payment_id}</span>
        </div>
      </td>
      <td className="py-3 px-4 align-top text-sm font-bold tabular-nums whitespace-nowrap">{formatINR(payment.amount)}</td>
      <td className="py-3 px-4 align-top">
        <div className="flex flex-col items-start gap-1">
          <CopyValue value={payment.external_payment_id} label="Razorpay ID" dark={dark} />
          <ProofHints payment={payment} dark={dark} />
        </div>
      </td>
      <td className="py-3 px-4 align-top">
        <VerificationPill payment={payment} />
      </td>
      <td className={`py-3 px-4 align-top text-xs whitespace-nowrap ${muted}`}>
        <ActivityTime payment={payment} />
      </td>
      <td className="py-3 px-4 align-middle text-right">
        <FiChevronRight className={muted} size={16} />
      </td>
    </tr>
  );
}

function PaymentCard({ payment, dark, onOpen }: { payment: AdminExternalPayment; dark: boolean; onOpen: (payment: AdminExternalPayment) => void }) {
  const muted = festMuted(dark);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(payment)}
      onKeyDown={openOnEnter(payment, onOpen)}
      className={`p-4 space-y-2 cursor-pointer transition-colors outline-none focus-visible:bg-violet-500/10 ${festRowHover(dark)}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{payment.payer?.full_name || 'Unknown payer'}</p>
          <p className={`text-[11px] font-mono truncate ${muted}`}>{payment.payer?.anwesha_id || payment.user_id}</p>
        </div>
        <span className="text-sm font-bold tabular-nums shrink-0">{formatINR(payment.amount)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <VerificationPill payment={payment} />
        <span className={`text-xs ${muted}`}>{payment.label}</span>
      </div>
      <p className={`text-xs truncate ${muted}`}>
        {payment.payer?.email_id || '—'} · <span className="font-mono">{payment.payer?.phone_number || '—'}</span>
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CopyValue value={payment.external_payment_id} label="Razorpay ID" dark={dark} fallback="No Razorpay ID yet" />
        <span className={`text-[11px] ${muted}`}>
          <ActivityTime payment={payment} />
        </span>
      </div>
    </div>
  );
}

export default function ExternalPaymentsTable({ payments, dark, onOpen }: ExternalPaymentsTableProps) {
  return (
    <>
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className={festTableHead(dark)}>
            <tr>
              <th className="py-3 px-4">Payer</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">For</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Razorpay ID</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Submitted</th>
              <th className="py-3 px-4" aria-label="Open" />
            </tr>
          </thead>
          <tbody className={festDivide(dark)}>
            {payments.map((payment) => (
              <PaymentRow key={payment.payment_id} payment={payment} dark={dark} onOpen={onOpen} />
            ))}
          </tbody>
        </table>
      </div>
      <div className={`lg:hidden ${festDivide(dark)}`}>
        {payments.map((payment) => (
          <PaymentCard key={payment.payment_id} payment={payment} dark={dark} onOpen={onOpen} />
        ))}
      </div>
    </>
  );
}
