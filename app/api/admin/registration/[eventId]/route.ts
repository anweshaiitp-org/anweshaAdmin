import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export async function GET(req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  // Event IDs may hold characters such as "#", and may arrive encoded or not
  const { eventId } = await params;
  return proxyToBackend(`/registration/admin/${encodeURIComponent(decodeURIComponent(eventId))}${req.nextUrl.search}`);
}
