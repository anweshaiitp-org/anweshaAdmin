'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FiRefreshCw, FiSearch } from 'react-icons/fi';
import type { AdminExternalPayment, ExternalPaymentFilter } from '@/types/externalPayments';
import { useFestResource } from '@/hooks/useFestResource';
import { publishSubmittedPaymentCount, refreshSubmittedPaymentCount, useSubmittedPaymentCount } from '@/hooks/useSubmittedPaymentCount';
import { fetchExternalPayments } from '@/lib/externalPaymentService';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '@/components/fest/LoadingBlock';
import EmptyOrders from '@/components/fest/orders/EmptyOrders';
import { festCard, festGhostButton, festInput, festTab } from '@/components/fest/styles';
import ExternalPaymentDrawer from './ExternalPaymentDrawer';
import ExternalPaymentsTable from './ExternalPaymentsTable';
import { VERIFICATION_VIEWS, VIEW_LABELS, filterPayments } from './verificationUtils';

interface ExternalPaymentsViewProps {
  dark: boolean;
  initialView: ExternalPaymentFilter;
  onViewChange: (view: ExternalPaymentFilter) => void;
}

const EMPTY_HINTS: Record<ExternalPaymentFilter, string> = {
  SUBMITTED: 'Nothing to verify. Payments appear here once a payer submits their Razorpay payment ID.',
  AWAITING_PROOF: 'No payer is midway through a Razorpay payment.',
  REJECTED: 'No rejected payments.',
  CONFIRMED: 'No payments confirmed yet.',
  ALL: 'No payments have used a Razorpay link yet.'
};

function PaymentsPanel({ status, dark }: { status: ExternalPaymentFilter; dark: boolean }) {
  const loader = useCallback(async () => (await fetchExternalPayments(status)).payments || [], [status]);
  const payments = useFestResource<AdminExternalPayment[]>(loader, true, 'Failed to load payments');
  const { reload } = payments;
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => payments.data || [], [payments.data]);
  const visible = useMemo(() => filterPayments(list, query), [list, query]);

  useEffect(() => {
    if (status === 'SUBMITTED' && payments.data) publishSubmittedPaymentCount(payments.data.length);
  }, [status, payments.data]);

  const open = useCallback((payment: AdminExternalPayment) => setOpenId(payment.payment_id), []);
  const closeDrawer = useCallback(() => setOpenId(null), []);

  const handleChanged = useCallback(() => {
    reload();
    if (status !== 'SUBMITTED') void refreshSubmittedPaymentCount();
  }, [reload, status]);

  if (payments.loading && !payments.data) return <LoadingBlock label="Loading payments…" dark={dark} />;
  if (payments.error && !payments.data) return <ErrorState message={payments.error} onRetry={reload} />;

  const filtered = query.trim() !== '';

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search payer, Anwesha ID, email, phone, Razorpay ID…"
            aria-label="Search payments"
            className={festInput(dark, { icon: true })}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-xs ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
            {visible.length} of {list.length} payment{list.length === 1 ? '' : 's'}
          </span>
          <button type="button" onClick={reload} disabled={payments.loading} className={festGhostButton(dark)}>
            <FiRefreshCw size={14} className={payments.loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {payments.error && <p className="text-xs font-semibold text-rose-500">Could not refresh the list: {payments.error}</p>}

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <EmptyOrders
            title={filtered ? 'No payments match your search' : `No ${VIEW_LABELS[status].toLowerCase()} payments`}
            hint={filtered ? 'Try a different name, ID or phone number.' : EMPTY_HINTS[status]}
          />
        ) : (
          <ExternalPaymentsTable payments={visible} dark={dark} onOpen={open} />
        )}
      </div>

      <ExternalPaymentDrawer paymentId={openId} dark={dark} onClose={closeDrawer} onChanged={handleChanged} />
    </div>
  );
}

export default function ExternalPaymentsView({ dark, initialView, onViewChange }: ExternalPaymentsViewProps) {
  const [view, setView] = useState<ExternalPaymentFilter>(initialView);
  const submittedCount = useSubmittedPaymentCount(true);

  const select = (next: ExternalPaymentFilter) => {
    setView(next);
    onViewChange(next);
  };

  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-1 border-b overflow-x-auto ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
        {VERIFICATION_VIEWS.map((entry) => {
          const active = view === entry;
          const showCount = entry === 'SUBMITTED' && submittedCount > 0;
          return (
            <button key={entry} type="button" onClick={() => select(entry)} className={festTab(active, dark)}>
              {VIEW_LABELS[entry]}
              {showCount && (
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${active ? 'bg-violet-500/15 text-violet-500' : 'bg-amber-500/15 text-amber-500'}`}>
                  {submittedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <PaymentsPanel key={view} status={view} dark={dark} />
    </div>
  );
}
