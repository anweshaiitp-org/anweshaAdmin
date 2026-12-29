'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import type { AdminExternalPayment, ExternalPaymentFilter } from '@/types/externalPayments';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useFestResource } from '@/hooks/useFestResource';
import { publishSubmittedPaymentCount, refreshSubmittedPaymentCount, useSubmittedPaymentCount } from '@/hooks/useSubmittedPaymentCount';
import { fetchExternalPayments } from '@/lib/externalPaymentService';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '@/components/fest/LoadingBlock';
import EmptyOrders from '@/components/fest/orders/EmptyOrders';
import { festCard } from '@/components/fest/styles';
import IconButton from '@/components/ui/IconButton';
import SearchField from '@/components/ui/SearchField';
import Tabs from '@/components/ui/Tabs';
import { useUrlState } from '@/hooks/useUrlState';
import ExternalPaymentDrawer from './ExternalPaymentDrawer';
import ExternalPaymentsTable from './ExternalPaymentsTable';
import { VERIFICATION_VIEWS, VIEW_LABELS, filterPayments, resolveView } from './verificationUtils';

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
  const [query, setQuery] = useUrlState('q', '');
  const [openId, setOpenId] = useUrlState('payment', '');

  const list = useMemo(() => payments.data || [], [payments.data]);
  const visible = useMemo(() => filterPayments(list, query), [list, query]);

  const [size, setSize] = useRows();
  const paged = usePaged(visible, size, { key: query, name: status.toLowerCase() });

  useEffect(() => {
    if (status === 'SUBMITTED' && payments.data) publishSubmittedPaymentCount(payments.data.length);
  }, [status, payments.data]);

  const open = useCallback((payment: AdminExternalPayment) => setOpenId(payment.payment_id), [setOpenId]);
  const closeDrawer = useCallback(() => setOpenId(''), [setOpenId]);

  const handleChanged = useCallback(() => {
    reload();
    if (status !== 'SUBMITTED') void refreshSubmittedPaymentCount();
  }, [reload, status]);

  if (payments.loading && !payments.data) return <LoadingBlock label="Loading payments" dark={dark} />;
  if (payments.error && !payments.data) return <ErrorState message={payments.error} onRetry={reload} />;

  const filtered = query.trim() !== '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField value={query} onChange={setQuery} placeholder="Payer, ID, email, phone or Razorpay ID" className="basis-full sm:max-w-sm sm:basis-auto sm:flex-1" />
        <RowsSelect value={size} onChange={setSize} />
        <span className="ml-auto"><IconButton icon={FiRefreshCw} label="Refresh" onClick={reload} disabled={payments.loading} spinning={payments.loading} /></span>
      </div>

      {payments.error && <p className="text-xs font-semibold text-rose-500">Could not refresh the list: {payments.error}</p>}

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <EmptyOrders
            title={filtered ? 'No payments match your search' : `No ${VIEW_LABELS[status].toLowerCase()} payments`}
            hint={filtered ? 'Try a different name, ID or phone number.' : EMPTY_HINTS[status]}
          />
        ) : (
          <ExternalPaymentsTable payments={paged.shown} dark={dark} onOpen={open} />
        )}
      </div>

      <Pager {...paged.pager} />

      <ExternalPaymentDrawer paymentId={openId || null} dark={dark} onClose={closeDrawer} onChanged={handleChanged} />
    </div>
  );
}

export default function ExternalPaymentsView({ dark }: { dark: boolean }) {
  const [saved, setView] = useUrlState('status', 'submitted');
  const view = resolveView(saved);
  const submittedCount = useSubmittedPaymentCount(true);

  return (
    <div className="space-y-4">
      <Tabs label="Status" value={view} onChange={(next) => setView(next.toLowerCase())} items={VERIFICATION_VIEWS.map((entry) => ({ value: entry, label: VIEW_LABELS[entry], count: entry === 'SUBMITTED' ? submittedCount : undefined, alert: true }))} />
      <PaymentsPanel key={view} status={view} dark={dark} />
    </div>
  );
}
