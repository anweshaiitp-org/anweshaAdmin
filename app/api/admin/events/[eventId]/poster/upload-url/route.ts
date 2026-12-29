import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ eventId: string }> };
const path = async ({ params }: Context) => `/events/${encodeURIComponent(decodeURIComponent((await params).eventId))}/poster/upload-url`;

export async function GET(request: NextRequest, context: Context) {
  return proxyToBackend((await path(context)) + request.nextUrl.search);
}
