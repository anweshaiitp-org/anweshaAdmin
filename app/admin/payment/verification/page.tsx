'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import ExternalPaymentsView from '@/components/payment/verification/ExternalPaymentsView';
import PageHeader from '@/components/ui/PageHeader';

export default function PaymentVerificationPage() {
  const { isDarkMode: dark } = useAuth();
  return (
    <div className="space-y-5">
      <PageHeader title="Verify payments" description="Payments made on a Razorpay link. Find each one in the Razorpay dashboard, then confirm or reject it." />
      <ExternalPaymentsView dark={dark} />
    </div>
  );
}
