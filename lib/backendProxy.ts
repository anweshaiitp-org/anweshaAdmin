import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/auth';
import { VIEW_AS } from '@/lib/viewAs';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
interface Options { method?: Method; body?: string; timeoutMs?: number }

const json = (status: number, message: string) => NextResponse.json({ success: false, message }, { status });

/** These only read, although they are sent as POST. */
const READING_POSTS = ['/registration/admin/export', '/registration/admin/export/links'];
const COUNTING_POSTS = /^\/admin\/tickets\/broadcast$|^\/registration\/admin\/[^/]+\/exit-all$/;

const changesNothing = (path: string, method: Method, body?: string): boolean => {
  const address = path.split('?')[0];
  // With an upload link the browser can store a file by itself
  if (method === 'GET') return !address.endsWith('/upload-url');
  if (method !== 'POST') return false;
  if (READING_POSTS.includes(address)) return true;
  if (!COUNTING_POSTS.test(address)) return false;
  try { return JSON.parse(body || '{}')?.dry_run === true; } catch { return false; }
};

/** Calls the backend as the signed-in person. Failures come back as an answer that a page can show. */
export async function callBackend(path: string, { method = 'GET', body, timeoutMs = 29_000 }: Options = {}): Promise<{ status: number; data: Record<string, unknown> } | NextResponse> {
  const session = await auth();
  if (!session?.accessToken) return json(401, 'Your session has ended. Sign in again.');
  // The request would run with the full access of the Super Admin who is only looking as another role
  if (!changesNothing(path, method, body) && (await cookies()).get(VIEW_AS)?.value) return json(403, 'You are viewing the portal as another role, so nothing was changed. Exit that view first.');
  try {
    const response = await fetch(`${(process.env.BACKEND_URL || '').trim().replace(/\/+$/, '')}${path}`, {
      method,
      headers: { Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json' },
      body: body || undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await response.json().catch(() => ({ success: false, message: 'The server gave an unreadable answer.' }));
    return { status: response.status, data };
  } catch (error) {
    console.error(`Backend request to ${path.split('?')[0]} failed:`, error instanceof Error ? error.message : error);
    return error instanceof Error && error.name === 'TimeoutError'
      ? json(504, 'The server took too long to answer. Try again.')
      : json(502, 'The server cannot be reached. Try again.');
  }
}

/** Passes the backend's answer on unchanged. */
export async function proxyToBackend(path: string, options: Options = {}) {
  const result = await callBackend(path, options);
  return result instanceof NextResponse ? result : NextResponse.json(result.data, { status: result.status });
}

/** Everything below one address of the backend, for a `[...path]` route. */
export function forwardBelow(base: string, allowed: (segments: string[]) => boolean = () => true) {
  return async (request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) => {
    const segments = ((await params).path || []).filter(Boolean);
    if (segments.length === 0 || segments.some((part) => part === '.' || part === '..') || !allowed(segments)) return json(404, 'This address does not exist.');
    const method = request.method as Method;
    const body = method === 'GET' ? undefined : await request.text();
    return proxyToBackend(`${base}/${segments.map(encodeURIComponent).join('/')}${request.nextUrl.search}`, { method, body });
  };
}
