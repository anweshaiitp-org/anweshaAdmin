import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

/** Only our stored files and Google profile photos. Any other address could reach machines inside our network. */
const isAllowed = (url: URL): boolean => {
  if (process.env.NODE_ENV !== 'production' && url.hostname.endsWith('localhost.localstack.cloud')) return true;
  if (url.protocol !== 'https:' || url.port || url.username) return false;
  return /^([a-z0-9-]+\.)?s3([.-][a-z0-9-]+)?\.amazonaws\.com$/.test(url.hostname) || url.hostname === 'lh3.googleusercontent.com';
};

const failure = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const session = await auth().catch(() => null);
  if (!session?.accessToken) return failure(401, 'Unauthorized');

  let url: URL;
  try {
    url = new URL(req.nextUrl.searchParams.get('url') || '');
  } catch {
    return failure(400, 'Missing or invalid url');
  }
  if (!isAllowed(url)) return failure(400, 'This address is not allowed');

  try {
    const res = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!res.ok) return failure(502, 'Could not load the file');
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!TYPES.includes(type) || Number(res.headers.get('content-length') || 0) > MAX_BYTES) return failure(415, 'This file cannot be shown');
    const file = await res.arrayBuffer();
    if (file.byteLength > MAX_BYTES) return failure(415, 'This file cannot be shown');
    return new NextResponse(file, {
      status: 200,
      // These are ID cards: they must not stay in any cache
      headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
    });
  } catch (error) {
    console.error('Image proxy error:', error instanceof Error ? error.name : 'unknown');
    return failure(502, 'Could not load the file');
  }
}
