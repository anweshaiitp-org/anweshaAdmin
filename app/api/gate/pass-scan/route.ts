import { NextResponse, type NextRequest } from 'next/server';
import { callBackend } from '@/lib/backendProxy';

/** Reads any ticket or pass. A backend without this address yet still answers at the older one. */
export async function POST(request: NextRequest) {
  const body = await request.text();
  let result = await callBackend('/admin/gate/pass-scan', { method: 'POST', body });
  if (!(result instanceof NextResponse) && result.status === 404) result = await callBackend('/admin/gate/scan', { method: 'POST', body });
  return result instanceof NextResponse ? result : NextResponse.json(result.data, { status: result.status });
}
