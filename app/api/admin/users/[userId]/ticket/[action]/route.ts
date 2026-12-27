import { NextResponse, type NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

const ACTIONS = ['generate', 'revoke', 'restore', 'reset-qr'];

export async function POST(req: NextRequest, { params }: { params: Promise<{ userId: string; action: string }> }) {
  const { userId, action } = await params;
  if (!ACTIONS.includes(action)) return NextResponse.json({ success: false, message: 'Unknown ticket action' }, { status: 404 });
  return proxyToBackend(`/admin/users/${encodeURIComponent(userId)}/ticket/${action}`, { method: 'POST', body: (await req.text()) || '{}' });
}
