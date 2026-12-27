import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export async function GET() {
  return proxyToBackend('/admin/tickets/broadcast', { method: 'GET' });
}

export async function POST(req: NextRequest) {
  return proxyToBackend('/admin/tickets/broadcast', { method: 'POST', body: (await req.text()) || '{}' });
}
