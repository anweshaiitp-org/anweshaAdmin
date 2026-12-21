import { useEffect, useState } from 'react';
import { fetchExternalPayments } from '@/lib/externalPaymentService';

const COUNT_EVENT = 'payments:submitted-proofs';

export const publishSubmittedPaymentCount = (count: number) => {
  window.dispatchEvent(new CustomEvent<number>(COUNT_EVENT, { detail: count }));
};

export const refreshSubmittedPaymentCount = () =>
  fetchExternalPayments('SUBMITTED')
    .then(({ payments }) => publishSubmittedPaymentCount(payments.length))
    .catch(() => undefined);

export function useSubmittedPaymentCount(enabled: boolean) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchExternalPayments('SUBMITTED')
      .then(({ payments }) => {
        if (active) setCount(payments.length);
      })
      .catch(() => undefined);
    const onCount = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === 'number') setCount(event.detail);
    };
    window.addEventListener(COUNT_EVENT, onCount);
    return () => {
      active = false;
      window.removeEventListener(COUNT_EVENT, onCount);
    };
  }, [enabled]);

  return enabled ? count : 0;
}
