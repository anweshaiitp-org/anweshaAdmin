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
      message: 'Access denied: Only Super Administrators can view permissions catalogue.'
    }, { status: 403 });
  }

  const token = (session as any)?.accessToken;
  const url = `${BACKEND_URL}/admin/permissions`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
