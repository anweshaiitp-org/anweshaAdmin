import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

const BACKEND_URL = process.env.BACKEND_URL;

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;

  try {
    const session = await auth();
    const token = (session as any)?.accessToken || req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

    const url = `${BACKEND_URL}/admin/logs${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token && token !== 'null' && token !== 'undefined') {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(url, {
      headers,
      cache: 'no-store',
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const data = await res.json();
    if (res.ok && data?.success) {
      return NextResponse.json(data, { status: 200 });
    }

    return NextResponse.json(data ?? { success: false, message: 'Logs are not available' }, { status: res.ok ? 502 : res.status });
  } catch (error: any) {
    console.warn('Admin logs request failed:', error?.message || error);
    return NextResponse.json({ success: false, message: 'Logs are not available right now' }, { status: 502 });
  }
}
