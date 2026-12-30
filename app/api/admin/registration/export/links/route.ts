import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

/** Links to college IDs. They stop working after a few minutes. */
export async function POST(request: NextRequest) {
  return proxyToBackend('/registration/admin/export/links', { method: 'POST', body: await request.text() });
}
