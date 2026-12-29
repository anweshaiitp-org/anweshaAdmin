import { NextRequest, NextResponse } from 'next/server';
import { callBackend } from '@/lib/backendProxy';

/** The numbers inside and outside. `?refresh=true` counts again; otherwise they may be up to 5 minutes old. */
export async function GET(req: NextRequest) {
  const fresh = req.nextUrl.searchParams.get('refresh') === 'true';
  const result = await callBackend(`/admin/users/dashboard${fresh ? '?refresh=true' : ''}`);
  if (result instanceof NextResponse) return result;
  if (result.status !== 200) return NextResponse.json(result.data, { status: result.status });
  const data = (result.data.data || result.data) as { gateStats?: unknown; cachedAt?: string };
  return NextResponse.json({ success: true, gateStats: data.gateStats || {}, countedAt: data.cachedAt || null });
}
