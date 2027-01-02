import type {
  AdminFestFormDetail,
  AdminFestOrder,
  BedAvailability,
  Coupon,
  CouponPayload,
  EntitlementLookup,
  EntitlementView,
  FestConfig,
  FestConfigUpdate,
  FestOrderDetail,
  FestOrdersPage,
  FestOrdersQuery,
  FestOverview,
  FestPeople,
  MarkPaidResult,
  TeamRequest,
  TeamRequestStatus,
  TeamRequestUpdate
} from '@/types/fest';
import type { EntryDetails } from '@/types/forms';
import type { PaymentRouting, PaymentRoutingUpdate } from '@/types/externalPayments';
import type {
  AdminWorkshop,
  WorkshopCreatePayload,
  WorkshopPosterContentType,
  WorkshopPosterUploadTicket,
  WorkshopRegistrationsResult,
  WorkshopUpdatePayload
} from '@/types/workshops';

const BASE = '/api/admin/fest';

export class FestApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'FestApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ErrorBody {
  message?: string;
  code?: string;
  details?: unknown;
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
    throw new FestApiError('Network error. Check your connection and try again.', 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & ErrorBody;
  if (!res.ok) {
    throw new FestApiError(data.message || fallback, res.status, data.code, data.details);
  }
  return data;
}

const enc = encodeURIComponent;

export const fetchFestConfig = () =>
  request<{ config: FestConfig }>('config', { method: 'GET', fallback: 'Failed to load fest settings' });

export const updateFestConfig = (payload: FestConfigUpdate) =>
  request<{ config: FestConfig }>('config', {
    method: 'PUT',
    body: JSON.stringify(payload),
    fallback: 'Failed to save fest settings'
  });

export const getPaymentRouting = () =>
  request<{ routing: PaymentRouting }>('payment-routing', { method: 'GET', fallback: 'Failed to load payment links' });

export const savePaymentRouting = (payload: PaymentRoutingUpdate) =>
  request<{ routing: PaymentRouting }>('payment-routing', {
    method: 'PUT',
    body: JSON.stringify(payload),
    fallback: 'Failed to save payment links'
  });

export const fetchFestOverview = () =>
  request<FestOverview>('overview', { method: 'GET', fallback: 'Failed to load fest overview' });

export const fetchFestOrders = (query: FestOrdersQuery) => {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.form_id) params.set('form_id', query.form_id);
  if (query.limit) params.set('limit', String(query.limit));
  if (query.cursor) params.set('cursor', query.cursor);
  return request<FestOrdersPage>(`orders?${params.toString()}`, { method: 'GET', fallback: 'Failed to load orders' });
};

export const fetchAllFestOrders = async (
  query: Omit<FestOrdersQuery, 'cursor' | 'limit'>,
  predicate: (order: AdminFestOrder) => boolean = () => true,
  maxPages = 10
) => {
  const orders: AdminFestOrder[] = [];
  let cursor: string | undefined;
  let pages = 0;
  do {
    const page = await fetchFestOrders({ ...query, limit: 200, cursor });
    orders.push(...page.orders.filter(predicate));
    cursor = page.cursor;
    pages += 1;
  } while (cursor && pages < maxPages);
  return { orders, truncated: Boolean(cursor) };
};

export const fetchFestOrder = (orderId: string) =>
  request<FestOrderDetail>(`orders/${enc(orderId)}`, { method: 'GET', fallback: 'Failed to load order' });

export const markFestOrderPaid = (orderId: string, reference: string, amount?: number) =>
  request<{ result: MarkPaidResult; order: AdminFestOrder }>(`orders/${enc(orderId)}/mark-paid`, {
    method: 'POST',
    body: JSON.stringify({ reference, amount }),
    fallback: 'Failed to mark the order as paid'
  });

export const cancelFestOrder = (orderId: string) =>
  request<{ order: AdminFestOrder }>(`orders/${enc(orderId)}/cancel`, {
    method: 'POST',
    body: '{}',
    fallback: 'Failed to cancel the order'
  });

export const retryFestOrderFulfillment = (orderId: string) =>
  request<{ order: AdminFestOrder }>(`orders/${enc(orderId)}/retry-fulfillment`, {
    method: 'POST',
    body: '{}',
    fallback: 'Failed to retry fulfilment'
  });

export const fetchCoupons = (formId?: string) =>
  request<{ coupons: Coupon[] }>(`coupons${formId ? `?form_id=${enc(formId)}` : ''}`, {
    method: 'GET',
    fallback: 'Failed to load coupons'
  });

export const createCoupon = (payload: CouponPayload) =>
  request<{ coupon: Coupon }>('coupons', {
    method: 'POST',
    body: JSON.stringify(payload),
    fallback: 'Failed to create coupon'
  });

export const updateCoupon = (code: string, payload: CouponPayload) =>
  request<{ coupon: Coupon }>(`coupons/${enc(code)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    fallback: 'Failed to update coupon'
  });

export const deleteCoupon = (code: string) =>
  request<{ message: string }>(`coupons/${enc(code)}`, { method: 'DELETE', fallback: 'Failed to delete coupon' });

export const fetchFestFormDetail = (formId: string) =>
  request<AdminFestFormDetail>(`forms/${enc(formId)}`, { method: 'GET', fallback: 'Failed to load registration details' });

export const updateFormEntry = (formId: string, entryId: string, details: EntryDetails) =>
  request<{ message: string }>(`forms/${enc(formId)}/entries/${enc(entryId)}`, {
    method: 'PATCH',
    body: JSON.stringify(details),
    fallback: 'Failed to save the entry'
  });

/** `notes` says which orders still need a refund or a lower amount. */
export const deleteFormEntry = (formId: string, entryId: string) =>
  request<{ message: string; notes?: string[] }>(`forms/${enc(formId)}/entries/${enc(entryId)}`, { method: 'DELETE', fallback: 'Failed to delete the entry' });

export const fetchFestPeople = () =>
  request<FestPeople>('people', { method: 'GET', fallback: 'Failed to load the people of the fest' });

export const fetchEntitlement = (userId: string) =>
  request<EntitlementLookup>(`entitlements/${enc(userId)}`, { method: 'GET', fallback: 'Failed to load pass details' });

export const revokePass = (userId: string) =>
  request<{ entitlement: EntitlementView }>(`entitlements/${enc(userId)}/revoke`, {
    method: 'POST',
    body: '{}',
    fallback: 'Failed to revoke the pass'
  });

export const restorePass = (userId: string) =>
  request<{ entitlement: EntitlementView }>(`entitlements/${enc(userId)}/restore`, {
    method: 'POST',
    body: '{}',
    fallback: 'Failed to restore the pass'
  });

export const fetchBedAvailability = () =>
  request<{ beds: BedAvailability[] }>('rooms/availability', { method: 'GET', fallback: 'Failed to load bed availability' });

export const fetchTeamRequests = (status?: TeamRequestStatus) =>
  request<{ requests: TeamRequest[] }>(`team-requests${status ? `?status=${enc(status)}` : ''}`, {
    method: 'GET',
    fallback: 'Failed to load team requests'
  });

export const updateTeamRequest = (requestId: string, payload: TeamRequestUpdate) =>
  request<{ request: TeamRequest }>(`team-requests/${enc(requestId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    fallback: 'Failed to update the request'
  });

export const fetchWorkshops = () =>
  request<{ workshops: AdminWorkshop[] }>('workshops', { method: 'GET', fallback: 'Failed to load workshops' });

export const createWorkshop = (payload: WorkshopCreatePayload) =>
  request<{ workshop: AdminWorkshop }>('workshops', {
    method: 'POST',
    body: JSON.stringify(payload),
    fallback: 'Failed to create the workshop'
  });

export const updateWorkshop = (workshopId: string, payload: WorkshopUpdatePayload) =>
  request<{ workshop: AdminWorkshop }>(`workshops/${enc(workshopId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    fallback: 'Failed to update the workshop'
  });

export const fetchWorkshopRegistrations = (workshopId: string) =>
  request<WorkshopRegistrationsResult>(`workshops/${enc(workshopId)}/registrations`, {
    method: 'GET',
    fallback: 'Failed to load workshop registrations'
  });

export const requestWorkshopPosterUpload = (contentType: WorkshopPosterContentType) =>
  request<WorkshopPosterUploadTicket>('workshops/poster-upload-url', {
    method: 'POST',
    body: JSON.stringify({ content_type: contentType }),
    fallback: 'Failed to prepare the poster upload'
  });

export const uploadWorkshopPoster = async (file: File, contentType: WorkshopPosterContentType) => {
  const ticket = await requestWorkshopPosterUpload(contentType);
  let res: Response;
  try {
    res = await fetch(ticket.upload_url, { method: 'PUT', headers: { 'Content-Type': contentType }, body: file });
  } catch {
    throw new FestApiError('Network error while uploading the poster. Try again.', 0);
  }
  if (!res.ok) throw new FestApiError('The poster upload failed. Try again.', res.status);
  return ticket.file_key;
};
