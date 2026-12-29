import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { loadAccess } from '@/lib/serverAccess';

export async function GET() {
  const session = await auth();
  if (!session?.accessToken) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ success: true, data: await loadAccess(session.accessToken, session.user.role) });
}
