import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export function GET(request: NextRequest) {
  return proxyToBackend(`/events${request.nextUrl.search}`);
}

export async function POST(request: NextRequest) {
  return proxyToBackend('/events', { method: 'POST', body: await request.text() });
}
