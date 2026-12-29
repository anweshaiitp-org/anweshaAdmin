'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAccess } from '@/context/AccessContext';
import { fetchPaymentAnalytics } from '@/lib/paymentService';
import { exportAllPayments } from '@/lib/exportUtils';
import { purposeName } from '@/lib/paymentLabels';
import { count, errorText, plural, rupees } from '@/lib/format';
import type { PaymentAnalyticsResponse } from '@/types/payment';
import ExportDropdown from '@/components/common/ExportDropdown';
import { words } from '@/components/ui/Badge';
import BarList from '@/components/ui/BarList';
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
  const sources = Object.entries(stats.by_domain || {}).sort((a, b) => b[1].amount_paid - a[1].amount_paid);

  return (
    <div className="space-y-5">
      <PageHeader title="Payments" onRefresh={() => void load()} refreshing={loading} actions={list && <ExportDropdown label="Export all payments" onExport={exportAllPayments} />} />
      <Stats
        items={[
          { label: 'Money received', value: rupees(totals.amount_paid) },
          { label: 'Paid', value: count(totals.paid_count), note: `${((stats.overall_conversion_rate || 0) * 100).toFixed(1)}% of ${count(totals.count)} attempts`, href: link('PAID') },
          { label: 'Pending', value: count(totals.pending_count), href: link('PENDING') },
          { label: 'Failed', value: count(totals.failed_count), href: link('FAILED') },
        ]}
      />
      <Section title="Money received by source">
        <BarList items={sources.map(([key, value]) => ({ key, label: purposeName(key), value: value.amount_paid, text: rupees(value.amount_paid), note: plural(value.paid_count, 'payment'), href: list ? `/admin/payment/list?domain=${key}` : undefined }))} empty="No money received yet." />
      </Section>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Payment methods"><BarList items={ranked(stats.gateway_insights?.top_payment_modes)} empty="No payment method known yet." /></Section>
        <Section title="Why payments failed"><BarList items={ranked(stats.gateway_insights?.failure_analysis)} empty="No failed payments." /></Section>
      </div>
    </div>
  );
}
