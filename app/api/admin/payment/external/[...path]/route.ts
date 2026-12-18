import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

type ExternalPaymentRouteContext = { params: Promise<{ path: string[] }> };

const backendUrl = () => (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');

async function forward(req: NextRequest, { params }: ExternalPaymentRouteContext) {
  const session = await auth();
  const token = session?.accessToken;
  if (!token) {
    return NextResponse.json({ success: false, message: 'Your session has expired. Please log in again.' }, { status: 401 });
  }

  const { path } = await params;
  const segments = (path || []).filter(Boolean);
  if (segments.length === 0 || segments.some((segment) => segment === '..' || segment === '.')) {
    return NextResponse.json({ success: false, message: 'Route not found' }, { status: 404 });
  }

  const target = `${backendUrl()}/payment/admin/external/${segments.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;
  const method = req.method.toUpperCase();
  const body = method === 'POST' ? await req.text() : undefined;

  try {
    const res = await fetch(target, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: body ? body : undefined,
      cache: 'no-store'
    });
    const text = await res.text();
    if (!text) {
      return NextResponse.json({ success: res.ok }, { status: res.status });
    }
    try {
      return NextResponse.json(JSON.parse(text), { status: res.status });
    } catch {
      return NextResponse.json({ success: false, message: text.slice(0, 500) }, { status: res.status });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not reach the payment service';
    return NextResponse.json({ success: false, message }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
