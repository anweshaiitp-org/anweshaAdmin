'use client';

import React from 'react';
import type { PaymentRouting } from '@/types/externalPayments';
import { useAccess } from '@/context/AccessContext';
import { useAuth } from '@/context/AuthContext';
import { useFestResource } from '@/hooks/useFestResource';
import { getPaymentRouting } from '@/lib/festService';
import PaymentLinksForm from '@/components/fest/paymentLinks/PaymentLinksForm';
import PageHeader from '@/components/ui/PageHeader';
import { ErrorState, TableSkeleton } from '@/components/ui/States';

const loadRouting = async () => (await getPaymentRouting()).routing;

export default function PaymentLinksPage() {
  const { isDarkMode: dark } = useAuth();
  const { isSuperAdmin } = useAccess();
  const routing = useFestResource<PaymentRouting>(loadRouting, true, 'The payment links could not be loaded.');
  return (
    <div className="space-y-5">
      <PageHeader title="Payment links" description="A Razorpay page that is used in place of AtomPay, for each kind of payment." onRefresh={routing.reload} refreshing={routing.loading} />
      {routing.data
        ? <PaymentLinksForm key={routing.data.updated_at || 'initial'} routing={routing.data} dark={dark} canEdit={isSuperAdmin} onSaved={(saved) => routing.setData(() => saved)} />
        : routing.error ? <ErrorState message={routing.error} onRetry={routing.reload} /> : <TableSkeleton />}
    </div>
  );
}
