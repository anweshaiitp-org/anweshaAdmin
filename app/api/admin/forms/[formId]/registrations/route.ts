import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ formId: string }> };
const path = async ({ params }: Context) => `/admin/forms/${encodeURIComponent((await params).formId)}/registrations`;

export async function GET(_request: NextRequest, context: Context) {
  return proxyToBackend(await path(context));
}
