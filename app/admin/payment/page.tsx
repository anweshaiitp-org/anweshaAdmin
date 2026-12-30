'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FiCheckCircle, FiClock, FiCreditCard, FiXCircle } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { fetchPaymentAnalytics } from '@/lib/paymentService';
import { exportAllPayments } from '@/lib/exportUtils';
import { purposeName } from '@/lib/paymentLabels';
import { count, errorText, plural, rupees } from '@/lib/format';
import type { PaymentAnalyticsResponse } from '@/types/payment';
import ExportDropdown from '@/components/common/ExportDropdown';
import { words } from '@/components/ui/Badge';
import BarList from '@/components/ui/BarList';
import type { Slice } from '@/components/ui/chart';
import Donut from '@/components/ui/Donut';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { ErrorState, PageSkeleton } from '@/components/ui/States';

const ranked = (values: Record<string, number> = {}) =>
  Object.entries(values).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([key, value]) => ({ key, label: words(key), value, text: count(value) }));

export default function PaymentOverviewPage() {
  const { can } = useAccess();
  const [stats, setStats] = useState<PaymentAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchPaymentAnalytics();
      if (!res?.totals) throw new Error('The server sent no statistics.');
      setStats(res);
    } catch (err) {
      setError(errorText(err, 'The payment statistics could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  if (!stats) return error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton />;
  const { totals } = stats;
  const list = can('payments:read');
  const link = (status: string) => (list ? `/admin/payment/list?status=${status}` : undefined);
  const rate = `${((stats.overall_conversion_rate || 0) * 100).toFixed(1)}%`;
  const others = totals.count - totals.paid_count - totals.pending_count - totals.failed_count;
  const outcomes: Slice[] = [
    { key: 'PAID', label: 'Paid', value: totals.paid_count, color: 'good', href: link('PAID') },
    { key: 'PENDING', label: 'Pending', value: totals.pending_count, color: 'wait', href: link('PENDING') },
    { key: 'FAILED', label: 'Failed', value: totals.failed_count, color: 'bad', href: link('FAILED') },
    ...(others > 0 ? [{ key: 'REST', label: 'Other', value: others, color: 'rest' as const }] : []),
  ];
  const sources = Object.entries(stats.by_domain || {}).sort((a, b) => b[1].amount_paid - a[1].amount_paid);

  return (
    <div className="space-y-5">
      <PageHeader title="Payments" onRefresh={() => void load()} refreshing={loading} actions={list && <ExportDropdown label="Export all payments" onExport={exportAllPayments} />} />
      <Stats
        items={[
          { label: 'Money received', value: rupees(totals.amount_paid), icon: FiCreditCard },
          { label: 'Paid', value: count(totals.paid_count), note: `${rate} of ${count(totals.count)} attempts`, share: stats.overall_conversion_rate || 0, href: link('PAID'), icon: FiCheckCircle },
          { label: 'Pending', value: count(totals.pending_count), href: link('PENDING'), icon: FiClock },
          { label: 'Failed', value: count(totals.failed_count), href: link('FAILED'), icon: FiXCircle },
        ]}
      />
      <div className="grid gap-5 lg:grid-cols-2">
      <Section title="How payment attempts end">
        <Donut slices={outcomes} center={{ value: rate, label: 'paid' }} empty="No payments yet." />
      </Section>
      <Section title="Money received by source">
        <BarList items={sources.map(([key, value]) => ({ key, label: purposeName(key), value: value.amount_paid, text: rupees(value.amount_paid), note: plural(value.paid_count, 'payment'), href: list ? `/admin/payment/list?domain=${key}` : undefined }))} empty="No money received yet." />
      </Section>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Payment methods"><BarList items={ranked(stats.gateway_insights?.top_payment_modes)} empty="No payment method known yet." /></Section>
        <Section title="Why payments failed"><BarList items={ranked(stats.gateway_insights?.failure_analysis)} empty="No failed payments." /></Section>
      </div>
    </div>
  );
}
