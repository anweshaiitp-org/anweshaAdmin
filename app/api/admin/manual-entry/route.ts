import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  return proxyToBackend('/admin/manual-entry', { method: 'POST', body: await request.text() });
}
