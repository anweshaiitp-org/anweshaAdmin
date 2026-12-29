import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const maxDuration = 60;

export function GET(request: NextRequest) {
  return proxyToBackend(`/admin/broadcast${request.nextUrl.search}`);
}

export async function POST(request: NextRequest) {
  return proxyToBackend('/admin/broadcast', { method: 'POST', body: await request.text() });
}
