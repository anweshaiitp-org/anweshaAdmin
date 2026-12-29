import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export function GET() {
  return proxyToBackend('/admin/accommodation/config');
}

export async function PUT(request: NextRequest) {
  return proxyToBackend('/admin/accommodation/config', { method: 'PUT', body: await request.text() });
}
