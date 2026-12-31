export interface QuickLink {
  link_id: string;
  title: string;
  url: string;
  note?: string;
}

export type QuickLinkInput = Omit<QuickLink, 'link_id'>;

async function request<T>(path: string, method: string, fallback: string, body?: QuickLinkInput): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/quick-links${path}`, { method, body: body && JSON.stringify(body), headers: { 'Content-Type': 'application/json' }, cache: 'no-store' });
  } catch {
    throw new Error('Network error. Check your connection and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || fallback);
  return data as T;
}

export const fetchQuickLinks = async () => (await request<{ links: QuickLink[] }>('', 'GET', 'Failed to load the links')).links;

/** Adds the link, or changes the one with this ID. */
export const saveQuickLink = async (input: QuickLinkInput, linkId?: string) =>
  (await request<{ link: QuickLink }>(linkId ? `/${encodeURIComponent(linkId)}` : '', linkId ? 'PUT' : 'POST', 'Failed to save the link', input)).link;

export const deleteQuickLink = (linkId: string) => request(`/${encodeURIComponent(linkId)}`, 'DELETE', 'Failed to delete the link');
