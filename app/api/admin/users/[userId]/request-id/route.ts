import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ userId: string }> };
const path = async ({ params }: Context) => `/admin/users/${encodeURIComponent((await params).userId)}/request-id`;

export async function POST(request: NextRequest, context: Context) {
  return proxyToBackend(await path(context), { method: 'POST', body: await request.text() });
}
