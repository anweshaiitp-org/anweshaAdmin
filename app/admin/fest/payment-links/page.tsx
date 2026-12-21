'use client';

import React from 'react';
import { FiCheckSquare, FiLink, FiSettings } from 'react-icons/fi';
import type { PaymentRouting } from '@/types/externalPayments';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { getPaymentRouting } from '@/lib/festService';
import ErrorState from '@/components/events/ErrorState';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import PaymentLinksForm from '@/components/fest/paymentLinks/PaymentLinksForm';

const loadRouting = async () => (await getPaymentRouting()).routing;

export default function PaymentLinksPage() {
  const { isDarkMode: dark, user } = useAuth();
  const { canManage, isLoading } = useFestAccess();
  const routing = useFestResource<PaymentRouting>(loadRouting, canManage, 'Failed to load payment links');
  const canEdit = user?.role === 'SUPER_ADMIN';

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canManage) return <Unauthorized />;

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiLink}
        title="Payment Links"
        subtitle="Send payers to a Razorpay page instead of AtomPay, per payment category"
        refreshing={routing.loading}
        onRefresh={routing.reload}
        links={[
          { href: '/admin/payment/verification', label: 'Verify payments', icon: FiCheckSquare },
          { href: '/admin/fest', label: 'Fest settings', icon: FiSettings }
        ]}
      />

      {routing.loading && !routing.data ? (
        <LoadingBlock label="Loading payment links…" dark={dark} />
      ) : routing.error && !routing.data ? (
        <ErrorState message={routing.error} onRetry={routing.reload} />
      ) : routing.data ? (
        <PaymentLinksForm
          key={routing.data.updated_at || 'initial'}
          routing={routing.data}
          dark={dark}
          canEdit={canEdit}
          onSaved={(saved) => routing.setData(() => saved)}
        />
      ) : null}
    </div>
  );
}
