import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const maxDuration = 60;
type Context = { params: Promise<{ broadcastId: string }> };
const path = async ({ params }: Context) => `/admin/broadcast/${encodeURIComponent((await params).broadcastId)}`;

export async function GET(_request: NextRequest, context: Context) {
  return proxyToBackend(await path(context));
}

export async function PUT(request: NextRequest, context: Context) {
  return proxyToBackend(await path(context), { method: 'PUT', body: await request.text() });
}
