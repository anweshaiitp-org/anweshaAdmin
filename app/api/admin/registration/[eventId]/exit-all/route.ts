import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ eventId: string }> };
const path = async ({ params }: Context) => `/registration/admin/${encodeURIComponent(decodeURIComponent((await params).eventId))}/exit-all`;

export async function POST(request: NextRequest, context: Context) {
  return proxyToBackend(await path(context), { method: 'POST', body: await request.text() });
}
