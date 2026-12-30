import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

/** Everybody in at least one of the chosen events or the fest, each person once. */
export async function POST(request: NextRequest) {
  return proxyToBackend('/registration/admin/export', { method: 'POST', body: await request.text() });
}
