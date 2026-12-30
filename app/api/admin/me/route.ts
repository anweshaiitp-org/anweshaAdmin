import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { auth } from '@/auth';
import { SUPER_ADMIN } from '@/lib/access';
import { callBackend } from '@/lib/backendProxy';
import { loadAccess } from '@/lib/serverAccess';
import { cleanRole, VIEW_AS } from '@/lib/viewAs';

export async function GET() {
  const session = await auth();
  if (!session?.accessToken) return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  const access = await loadAccess(session.accessToken, session.user.role);
  const store = await cookies();
  const wanted = cleanRole(store.get(VIEW_AS)?.value);
  if (!wanted) return NextResponse.json({ success: true, data: access });

  // Only a Super Admin may look as another role. Anyone else gets their own access.
  if (access.role !== SUPER_ADMIN) {
    store.delete(VIEW_AS);
    return NextResponse.json({ success: true, data: access });
  }
  const result = await callBackend(`/admin/roles/${encodeURIComponent(wanted)}`);
  if (result instanceof NextResponse) return result;
  const role = result.data.data as { name?: string; permissions?: unknown } | undefined;
  if (result.status !== 200 || !Array.isArray(role?.permissions)) return NextResponse.json({ success: false, message: 'This role could not be loaded.' }, { status: 502 });
  return NextResponse.json({ success: true, data: { role: wanted, permissions: role.permissions } });
}
