import type { ContactMessage, ContactStatus } from '@/types/contact';

async function request<T>(init: RequestInit, fallback: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/admin/contact', { ...init, headers: { 'Content-Type': 'application/json' }, cache: 'no-store' });
  } catch {
    throw new Error('Network error. Check your connection and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || fallback);
  return data as T;
}

export const fetchContactMessages = () =>
  request<{ messages: ContactMessage[]; sheet_url: string }>({ method: 'GET' }, 'Failed to load contact messages');

export const markContactMessage = (id: string, status: ContactStatus) =>
  request<{ message: ContactMessage }>({ method: 'PATCH', body: JSON.stringify({ id, status }) }, 'Failed to update the message');
