'use client';

import React, { use } from 'react';
import { useRouter } from 'next/navigation';
import { FiCheckSquare, FiLink, FiList } from 'react-icons/fi';
import type { ExternalPaymentFilter } from '@/types/externalPayments';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { PAYMENT_ADMIN_ROLES } from '@/lib/paymentLinks';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import ExternalPaymentsView from '@/components/payment/verification/ExternalPaymentsView';
import { resolveView } from '@/components/payment/verification/verificationUtils';

type SearchParams = { [key: string]: string | string[] | undefined };

export default function PaymentVerificationPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = use(searchParams);
  const router = useRouter();
  const { isDarkMode: dark, user, isLoading } = useAuth();

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!PAYMENT_ADMIN_ROLES.includes(user?.role || '')) return <Unauthorized />;

  const changeView = (view: ExternalPaymentFilter) =>
    router.replace(`/admin/payment/verification?status=${view.toLowerCase()}`, { scroll: false });

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiCheckSquare}
        title="Verify Payments"
        subtitle="Payments made on a Razorpay link. Find each one on the Razorpay dashboard, then confirm or reject it."
        links={[
          { href: '/admin/fest/payment-links', label: 'Payment links', icon: FiLink },
          { href: '/admin/payment/list', label: 'All transactions', icon: FiList }
        ]}
      />
      <ExternalPaymentsView dark={dark} initialView={resolveView(params.status)} onViewChange={changeView} />
    </div>
  );
}
