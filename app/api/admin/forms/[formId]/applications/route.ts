import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const maxDuration = 60;

type Context = { params: Promise<{ formId: string }> };
const path = async ({ params }: Context) => `/admin/forms/${encodeURIComponent((await params).formId)}/applications`;

export async function POST(request: NextRequest, context: Context) {
  return proxyToBackend(await path(context), { method: 'POST', body: await request.text() });
}
