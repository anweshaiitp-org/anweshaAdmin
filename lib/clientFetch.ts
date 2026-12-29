import { NO_NETWORK, checkNetwork } from './network';

/**
 * Everything the pages ask our own API for passes through here once:
 * - going back to a page shows it at once, from the answers it had a moment ago;
 * - a refused request is reported in place, without leaving the page;
 * - an ended session signs the person out.
 */
export interface Refusal {
  permission: string | null;
  message: string;
}

const KEEP_MS = 120_000;
const ARRIVAL_MS = 1_500;
const MAX_KEPT = 80;
const LIVE = /\/api\/(auth|gate|admin\/(logs|me|proxy-image))|document|photo|upload|poster/;
const ENDED = ['SESSION_ENDED', 'Invalid or expired token'];

interface Kept { at: number; status: number; type: string; body: string }
const kept = new Map<string, Kept>();
const running = new Map<string, Promise<Kept | Response>>();
const refusedListeners = new Set<(refusal: Refusal) => void>();
const endedListeners = new Set<() => void>();
let lastPath = '';
let arrivedAt = 0;
let installed = false;
let changes = 0;

export const onRefused = (listener: (refusal: Refusal) => void) => {
  refusedListeners.add(listener);
  return () => { refusedListeners.delete(listener); };
};
export const onSessionEnded = (listener: () => void) => {
  endedListeners.add(listener);
  return () => { endedListeners.delete(listener); };
};
export const forgetKeptAnswers = () => {
  changes += 1;
  kept.clear();
  running.clear();
};

const answer = (item: Kept) => new Response(item.body, { status: item.status, headers: { 'Content-Type': item.type } });

const inspect = async (response: Response, path: string, isRead = true) => {
  if (response.status !== 401 && response.status !== 403) return;
  const body = await response.clone().json().catch(() => null);
  if (response.status === 401 && body && (ENDED.includes(body.code) || ENDED.includes(body.message))) {
    endedListeners.forEach((listener) => listener());
  }
  if (isRead && response.status === 403 && !path.startsWith('/api/auth')) {
    const message = String(body?.message || '');
    if (body?.code === 'PERMISSION_DENIED' || /permission|forbidden|access denied/i.test(message)) {
      const permission = typeof body?.requiredPermission === 'string' && !body.requiredPermission.startsWith('role:') ? body.requiredPermission : null;
      refusedListeners.forEach((listener) => listener({ permission, message }));
    }
  }
};

export const installClientFetch = () => {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const plain = window.fetch.bind(window);
  /** "Failed to fetch" says nothing to a person. */
  const original: typeof fetch = async (input, init) => {
    try {
      return await plain(input, init);
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      void checkNetwork();
      throw new Error(NO_NETWORK, { cause: error });
    }
  };

  window.fetch = async (input, init) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request ? request.url : String(input), window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) return plain(input, init);

    const method = (init?.method || request?.method || 'GET').toUpperCase();
    if (method !== 'GET') {
      const response = await original(input, init);
      // Something may have changed, so no answer from before this moment is certain any more
      if (!url.pathname.startsWith('/api/auth')) forgetKeptAnswers();
      void inspect(response, url.pathname, false);
      return response;
    }

    if (LIVE.test(url.pathname)) {
      const response = await original(input, init);
      void inspect(response, url.pathname);
      return response;
    }

    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      arrivedAt = Date.now();
    }
    const key = url.pathname + url.search;
    const saved = kept.get(key);
    if (saved && Date.now() - arrivedAt < ARRIVAL_MS && Date.now() - saved.at < KEEP_MS) return answer(saved);

    const ask = async (): Promise<Kept | Response> => {
      const askedAt = changes;
      const response = await original(input, init);
      void inspect(response, url.pathname);
      const type = response.headers.get('content-type') || '';
      if (!response.ok || !type.includes('json')) return response;
      const item = { at: Date.now(), status: response.status, type, body: await response.text() };
      if (askedAt !== changes) return item;
      kept.delete(key);
      kept.set(key, item);
      if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value as string);
      return item;
    };

    if (init?.signal || request) {
      const result = await ask();
      return result instanceof Response ? result : answer(result);
    }
    let shared = running.get(key);
    if (!shared) {
      const mine = ask();
      shared = mine;
      running.set(key, mine);
      void mine.catch(() => undefined).finally(() => { if (running.get(key) === mine) running.delete(key); });
    }
    const result = await shared;
    return result instanceof Response ? result.clone() : answer(result);
  };
};
