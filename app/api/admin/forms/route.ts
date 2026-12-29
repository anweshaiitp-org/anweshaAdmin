import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export function GET() {
  return proxyToBackend('/admin/forms');
}

export async function POST(request: NextRequest) {
  return proxyToBackend('/admin/forms', { method: 'POST', body: await request.text() });
}
