import type { RegistrationSource, TicketAction, TicketDetails, TicketJob, TicketPreview, TicketSendRequest } from '@/types/tickets';

export const TICKET_SOURCES: { value: RegistrationSource; label: string }[] = [
  { value: 'WEBSITE', label: 'Website' },
  { value: 'ONSPOT', label: 'Manual entry' },
  { value: 'CUSTOM_FORM', label: 'Form' },
  { value: 'GROUP', label: 'Group' },
  { value: 'CONTINGENT', label: 'Contingent' },
  { value: 'GUEST', label: 'Guest checkout' }
];

const request = async <T>(url: string, body?: unknown): Promise<T> => {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
  return data;
};

const SEND_URL = '/api/admin/tickets/broadcast';
const userTicketUrl = (userId: string) => `/api/admin/users/${encodeURIComponent(userId)}/ticket`;

export const previewTickets = (options: TicketSendRequest) => request<TicketPreview>(SEND_URL, { ...options, dry_run: true });

export const sendTickets = (options: TicketSendRequest) => request<{ message: string; job: TicketJob }>(SEND_URL, options);

export const fetchTicketJob = () => request<{ job: TicketJob | null }>(SEND_URL);

export const fetchUserTicket = (userId: string) => request<{ data: TicketDetails }>(userTicketUrl(userId)).then((res) => res.data);

export const runTicketAction = (userId: string, action: TicketAction, body: { reason?: string; send_new?: boolean } = {}) =>
  request<{ message: string }>(`${userTicketUrl(userId)}/${action}`, body);
