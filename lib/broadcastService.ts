import type { Broadcast, BroadcastDraft, BroadcastSummary, EmailContent } from '@/types/broadcast';
import { roleName } from './roleNames';

const BASE = '/api/admin/broadcast';

export const AUDIENCES: Record<string, string> = {
  ALL: 'Everyone with an account',
  PAID_ANY: 'Everyone who has paid',
  EVENT_SPECIFIC: 'People of one event',
  ROLE_BASED: 'People with one role',
  ACCOMMODATION_SELECTED: 'People who asked for a stay',
  INCOMPLETE_PROFILE: 'People with an incomplete profile',
  SPECIFIC: 'People I pick',
};
export const audienceName = (audience: string, role?: string) =>
  audience === 'ROLE_BASED' && role ? `Role: ${roleName(role)}` : audience === 'SPECIFIC' ? 'Picked people' : AUDIENCES[audience] || audience;

export const emptyDraft = (): BroadcastDraft => ({ subject: '', audience: 'ALL', eventId: '', role: '', people: [], design: null });
export const draftOf = (item: Broadcast): BroadcastDraft => ({
  subject: item.subject || '', audience: item.audience || 'ALL', eventId: item.event_id || '', role: item.target_role || '',
  people: (item.anwesha_ids || []).map((id) => ({ anwesha_id: id, full_name: id })), design: item.unlayerDesign ?? null,
});

/** What still has to be chosen before the email can go out. */
export const draftProblem = (draft: BroadcastDraft): string => {
  if (!draft.subject.trim()) return 'Enter a subject.';
  if (draft.audience === 'SPECIFIC' && draft.people.length === 0) return 'Pick at least one person.';
  if (draft.audience === 'EVENT_SPECIFIC' && !draft.eventId) return 'Choose an event.';
  if (draft.audience === 'ROLE_BASED' && !draft.role) return 'Choose a role.';
  return '';
};

/** The answer did not arrive, but the emails may still be on their way. */
export class StillSending extends Error {}

const read = async (response: Response, fallback: string) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) throw new Error(data.message || fallback);
  return data;
};

export async function fetchBroadcasts(limit: number, lastKey?: string): Promise<{ broadcasts: BroadcastSummary[]; next?: string }> {
  const query = new URLSearchParams({ limit: String(limit), ...(lastKey ? { lastKey } : {}) });
  const { data } = await read(await fetch(`${BASE}?${query}`, { cache: 'no-store' }), 'The broadcasts could not be loaded.');
  return { broadcasts: data?.broadcasts || [], next: data?.lastKey ? btoa(JSON.stringify(data.lastKey)) : undefined };
}

export async function fetchBroadcast(id: string): Promise<Broadcast> {
  return (await read(await fetch(`${BASE}/${encodeURIComponent(id)}`, { cache: 'no-store' }), 'The broadcast could not be loaded.')).data;
}

/** `id` for a saved broadcast, none for a new one. */
async function submit(id: string | undefined, draft: BroadcastDraft, content: EmailContent, extra: object) {
  return fetch(id ? `${BASE}/${encodeURIComponent(id)}` : BASE, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject: draft.subject.trim(), audience: draft.audience, htmlContent: content.html, unlayerDesign: content.design,
      ...(draft.audience === 'SPECIFIC' ? { anweshaIds: draft.people.map((person) => person.anwesha_id) } : {}),
      ...(draft.audience === 'EVENT_SPECIFIC' ? { eventId: draft.eventId } : {}),
      ...(draft.audience === 'ROLE_BASED' ? { targetRole: draft.role } : {}),
      ...extra,
    }),
  });
}

export const saveDraft = async (id: string | undefined, draft: BroadcastDraft, content: EmailContent): Promise<string> =>
  (await read(await submit(id, draft, content, { isDraft: true }), 'The draft could not be saved.')).broadcastId || id;

export const countRecipients = async (id: string | undefined, draft: BroadcastDraft, content: EmailContent): Promise<number> =>
  (await read(await submit(id, draft, content, { dryRun: true }), 'The people could not be counted.')).recipient_count ?? 0;

export async function sendBroadcast(id: string | undefined, draft: BroadcastDraft, content: EmailContent): Promise<string> {
  let response: Response;
  try {
    response = await submit(id, draft, content, {});
  } catch {
    throw new StillSending('The connection was lost while sending. The emails may still go out. Look at the list before you send again.');
  }
  if (response.status === 504 || (response.status === 503 && (await response.clone().json().catch(() => ({}))).code !== 'ACCESS_CHECK_FAILED')) {
    throw new StillSending('This is a large broadcast and it is still being sent. Do not send it again. The list shows how far it is.');
  }
  return (await read(response, 'The broadcast could not be sent.')).message || 'Broadcast sent.';
}
