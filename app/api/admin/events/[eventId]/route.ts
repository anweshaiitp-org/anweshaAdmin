import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ eventId: string }> };
const path = async ({ params }: Context) => `/events/${encodeURIComponent(decodeURIComponent((await params).eventId))}`;

export async function GET(_request: NextRequest, context: Context) {
  return proxyToBackend(await path(context));
}

export async function PUT(request: NextRequest, context: Context) {
  return proxyToBackend(await path(context), { method: 'PUT', body: await request.text() });
}

export async function DELETE(_request: NextRequest, context: Context) {
  return proxyToBackend(await path(context), { method: 'DELETE' });
}
