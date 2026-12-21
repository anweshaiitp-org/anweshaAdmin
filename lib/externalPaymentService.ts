import type {
  AdminExternalPayment,
  ConfirmExternalPaymentPayload,
  ConfirmExternalPaymentResult,
  ExternalPaymentDetail,
  ExternalPaymentFilter
} from '@/types/externalPayments';

const BASE = '/api/admin/payment/external';

export class ExternalPaymentApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ExternalPaymentApiError';
    this.status = status;
    this.code = code;
  }
}

interface ErrorBody {
  message?: string;
  code?: string;
}

async function request<T>(path: string, init: RequestInit & { fallback: string }): Promise<T> {
  const { fallback, ...options } = init;
  let res: Response;
  try {
    res = await fetch(`${BASE}/${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      cache: 'no-store'
    });
  } catch {
    throw new ExternalPaymentApiError('Network error. Check your connection and try again.', 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & ErrorBody;
  if (!res.ok) {
    throw new ExternalPaymentApiError(data.message || fallback, res.status, data.code);
  }
  return data;
}

const enc = encodeURIComponent;

export const fetchExternalPayments = (status: ExternalPaymentFilter) =>
  request<{ payments: AdminExternalPayment[] }>(`payments?status=${enc(status)}`, {
    method: 'GET',
    fallback: 'Failed to load payments awaiting verification'
  });

export const fetchExternalPayment = (paymentId: string) =>
  request<ExternalPaymentDetail>(`payments/${enc(paymentId)}`, { method: 'GET', fallback: 'Failed to load the payment' });

export const confirmExternalPayment = (paymentId: string, payload: ConfirmExternalPaymentPayload) =>
  request<ConfirmExternalPaymentResult>(`payments/${enc(paymentId)}/confirm`, {
    method: 'POST',
    body: JSON.stringify(payload),
    fallback: 'Failed to confirm the payment'
  });

export const rejectExternalPayment = (paymentId: string, reason: string) =>
  request<{ payment: AdminExternalPayment }>(`payments/${enc(paymentId)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
    fallback: 'Failed to reject the payment'
  });
