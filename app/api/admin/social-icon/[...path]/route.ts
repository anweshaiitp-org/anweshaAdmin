import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

type SiRouteContext = { params: Promise<{ path: string[] }> };

const backendUrl = () => (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');

// Only these backend routes are reachable through this proxy:
//   /api/admin/social-icon/admin/...   -> /social-icon/admin/...
//   /api/admin/social-icon/leaderboard -> /social-icon/leaderboard
const isAllowed = (segments: string[]) => segments[0] === 'admin' || (segments.length === 1 && segments[0] === 'leaderboard');

async function forward(req: NextRequest, { params }: SiRouteContext) {
  const session = await auth();
  const token = session?.accessToken;
  if (!token) {
    return NextResponse.json({ success: false, message: 'Your session has expired. Please log in again.' }, { status: 401 });
  }

  const { path } = await params;
  const segments = (path || []).filter(Boolean);
  if (segments.length === 0 || segments.some((s) => s === '..' || s === '.') || !isAllowed(segments)) {
    return NextResponse.json({ success: false, message: 'Route not found' }, { status: 404 });
  }

  const target = `${backendUrl()}/social-icon/${segments.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;
  const method = req.method.toUpperCase();
  const body = method === 'POST' || method === 'PUT' ? await req.text() : undefined;

  try {
    const res = await fetch(target, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body || undefined,
      cache: 'no-store'
    });
    const text = await res.text();
    if (!text) return NextResponse.json({ success: res.ok }, { status: res.status });
    try {
      return NextResponse.json(JSON.parse(text), { status: res.status });
    } catch {
      return NextResponse.json({ success: false, message: text.slice(0, 500) }, { status: res.status });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not reach the social icon service';
    return NextResponse.json({ success: false, message }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
