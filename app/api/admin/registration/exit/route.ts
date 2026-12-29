import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export async function POST(request: NextRequest) {
  return proxyToBackend('/registration/admin/exit', { method: 'POST', body: await request.text() });
}
