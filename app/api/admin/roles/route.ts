import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

const BACKEND_URL = process.env.BACKEND_URL;

export async function GET(req: NextRequest) {
  const session = await auth();
  const role = (session as any)?.user?.role;
  if (role !== 'SUPER_ADMIN') {
    return NextResponse.json({
      success: false,
      code: 'PERMISSION_DENIED',
      message: 'Access denied: Only Super Administrators can manage roles.'
    }, { status: 403 });
  }

  const token = (session as any)?.accessToken;
  const url = `${BACKEND_URL}/admin/roles${req.nextUrl.search}`;

  try {
    const res = await fetch(url, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      cache: 'no-store'
    });
    
    const data = await res.json().catch(() => ({}));
    if (data && Array.isArray(data.data)) {
      data.data = data.data.map((r: any) => ({
        ...r,
        id: r.role_id || r.id,
        role_id: r.role_id || r.id,
      }));
    }
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const role = (session as any)?.user?.role;
  if (role !== 'SUPER_ADMIN') {
    return NextResponse.json({
      success: false,
      code: 'PERMISSION_DENIED',
      message: 'Access denied: Only Super Administrators can manage roles.'
    }, { status: 403 });
  }

  const token = (session as any)?.accessToken;
  const body = await req.json().catch(() => ({}));
  const url = `${BACKEND_URL}/admin/roles`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
      cache: 'no-store'
    });
    
    const data = await res.json().catch(() => ({}));
    if (data && Array.isArray(data.data)) {
      data.data = data.data.map((r: any) => ({
        ...r,
        id: r.role_id || r.id,
        role_id: r.role_id || r.id,
      }));
    }
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
