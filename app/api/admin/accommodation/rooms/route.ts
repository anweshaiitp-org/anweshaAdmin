import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

const PATH = '/admin/accommodation/rooms';

export function GET() {
  return proxyToBackend(PATH);
}

export async function POST(request: NextRequest) {
  return proxyToBackend(PATH, { method: 'POST', body: await request.text() });
}

export async function PUT(request: NextRequest) {
  return proxyToBackend(PATH, { method: 'PUT', body: await request.text() });
}

/** The room comes in the address or in the body. */
export async function DELETE(request: NextRequest) {
  const room = request.nextUrl.searchParams.get('room_id');
  return proxyToBackend(PATH, { method: 'DELETE', body: room ? JSON.stringify({ room_id: room }) : await request.text() });
}
