import { NextResponse, type NextRequest } from 'next/server';
import { callBackend } from '@/lib/backendProxy';

type Row = Record<string, string | undefined>;

/** Who is inside or outside one gate now. */
export async function GET(request: NextRequest) {
  const read = (name: string, fallback: string) => (request.nextUrl.searchParams.get(name) || fallback).trim().toUpperCase();
  const gate = read('gate', 'MAIN_GATE');
  const status = read('status', 'INSIDE');
  const search = read('search', '').toLowerCase();
  const field = gate === 'FEST_ARENA' ? 'festArena' : 'mainGate';

  const result = await callBackend(`/admin/users?gate=${encodeURIComponent(gate)}&status=${encodeURIComponent(status)}&all=true`);
  if (result instanceof NextResponse) return result;
  if (result.status !== 200) return NextResponse.json(result.data, { status: result.status });

  const users = ((result.data.data || result.data.users || []) as Row[])
    .filter((user) => (user[`${field}_status`] || '').trim().toUpperCase() === status)
    .map((user) => ({
      user_id: user.user_id || user.id || '',
      name: user.full_name || user.name || 'No name',
      email: user.email_id || user.email || '—',
      phone: user.phone_number || user.phone || '—',
      college: user.college_name || user.collage_name || user.college || '—',
      anwesha_id: user.anwesha_id || '—',
      gate_status: status,
      entry_time: user[`${field}_entryTime`],
      exit_time: user[`${field}_exitTime`],
    }))
    .filter((user) => !search || [user.name, user.email, user.phone, user.college, user.anwesha_id].some((value) => value.toLowerCase().includes(search)));
  return NextResponse.json({ success: true, gate, status, total: users.length, users });
}
