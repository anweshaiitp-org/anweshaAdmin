import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return proxyToBackend(`/admin/users/${encodeURIComponent(userId)}/ticket`, { method: 'GET' });
}
