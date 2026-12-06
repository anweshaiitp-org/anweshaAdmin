import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

const BACKEND_URL = process.env.BACKEND_URL;

function checkSuperAdmin(session: any) {
  const role = session?.user?.role;
  return role === 'SUPER_ADMIN';
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ roleId: string }> }
) {
  const { roleId } = await params;
  if (!roleId || roleId === 'undefined' || roleId === 'null') {
    return NextResponse.json({
      success: false,
      code: 'BAD_REQUEST',
      message: 'Invalid role ID provided.'
    }, { status: 400 });
  }

  const session = await auth();
  if (!checkSuperAdmin(session)) {
    return NextResponse.json({
      success: false,
      code: 'PERMISSION_DENIED',
      message: 'Access denied: Only Super Administrators can manage roles.'
    }, { status: 403 });
  }

  const token = (session as any)?.accessToken;
  const url = `${BACKEND_URL}/admin/roles/${encodeURIComponent(roleId)}`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    if (data && data.data && typeof data.data === 'object') {
      const rId = data.data.role_id || data.data.id || roleId;
      data.data.id = rId;
      data.data.role_id = rId;
    }
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ roleId: string }> }
) {
  const { roleId } = await params;
  const session = await auth();
  if (!checkSuperAdmin(session)) {
    return NextResponse.json({
      success: false,
      code: 'PERMISSION_DENIED',
      message: 'Access denied: Only Super Administrators can manage roles.'
    }, { status: 403 });
  }

  const token = (session as any)?.accessToken;
  const body = await req.json().catch(() => ({}));
  const url = `${BACKEND_URL}/admin/roles/${encodeURIComponent(roleId)}`;

  try {
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ roleId: string }> }
) {
  const { roleId } = await params;
  const session = await auth();
  if (!checkSuperAdmin(session)) {
    return NextResponse.json({
      success: false,
      code: 'PERMISSION_DENIED',
      message: 'Access denied: Only Super Administrators can manage roles.'
    }, { status: 403 });
  }

  const token = (session as any)?.accessToken;
  const url = `${BACKEND_URL}/admin/roles/${encodeURIComponent(roleId)}`;

  try {
    const res = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
