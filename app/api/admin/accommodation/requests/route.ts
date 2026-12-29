import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export function GET(request: NextRequest) {
  return proxyToBackend(`/admin/accommodation/requests${request.nextUrl.search}`);
}
