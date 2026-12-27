import { NextResponse } from 'next/server';
import { auth } from '@/auth';

/** Calls the backend as the signed-in admin and passes its answer on. */
export async function proxyToBackend(path: string, init: { method: 'GET' | 'POST'; body?: string }) {
  const session = await auth();
  const token = (session as { accessToken?: string } | null)?.accessToken;
  if (!token) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

  try {
    const res = await fetch(`${(process.env.BACKEND_URL || '').trim().replace(/\/+$/, '')}${path}`, {
      method: init.method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: init.body,
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({ success: false, message: 'The server gave an unreadable answer' }));
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error(`Backend request to ${path} failed:`, error);
    return NextResponse.json({ success: false, message: 'Could not reach the server' }, { status: 502 });
  }
}
