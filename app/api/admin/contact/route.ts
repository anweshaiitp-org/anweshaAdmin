import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { auth } from '@/auth';
import { holds } from '@/lib/access';
import { loadAccess } from '@/lib/serverAccess';
import { VIEW_AS } from '@/lib/viewAs';
import { CONTACT_STATUSES } from '@/types/contact';

const failure = (status: number, message: string) => NextResponse.json({ success: false, message }, { status });

/** The signed-in person when they may do this, or the answer that refuses them. The spreadsheet does not go through the backend, so this is the only check. */
const allow = async (permission: string) => {
  const session = await auth();
  if (!session?.accessToken) return failure(401, 'Your session has ended. Sign in again.');
  const { permissions } = await loadAccess(session.accessToken, session.user.role);
  return holds(permissions, permission) ? session : failure(403, 'You do not have permission for this.');
};

/** Calls the script inside the spreadsheet (docs/contact-sheet.gs). */
const callSheet = async (input: Record<string, string>) => {
  const url = (process.env.CONTACT_SHEET_SCRIPT_URL || '').trim();
  const key = (process.env.CONTACT_SHEET_KEY || '').trim();
  if (!url || !key) return failure(503, 'The spreadsheet is not connected yet. Follow the steps in docs/contact-sheet.gs.');
  try {
    const response = await fetch(url, { method: 'POST', body: JSON.stringify({ ...input, key }), cache: 'no-store', signal: AbortSignal.timeout(25_000) });
    const data = await response.json();
    if (data.ok) return NextResponse.json({ success: true, ...data, sheet_url: process.env.CONTACT_SHEET_URL || '' });
    if (data.code === 'NOT_FOUND') return failure(404, 'This message is no longer in the spreadsheet. Refresh the list.');
    console.error('Contact spreadsheet refused the request:', data.code);
    return failure(502, data.code === 'KEY' ? 'The spreadsheet did not accept the key. CONTACT_SHEET_KEY must be the same in .env and in the script.' : 'The spreadsheet could not do this. Try again.');
  } catch (error) {
    console.error('Contact spreadsheet request failed:', error instanceof Error ? error.message : error);
    return failure(502, 'The spreadsheet cannot be reached. Try again.');
  }
};

export async function GET() {
  const session = await allow('fest:read');
  return session instanceof NextResponse ? session : callSheet({ action: 'list' });
}

export async function PATCH(request: NextRequest) {
  const session = await allow('fest:manage');
  if (session instanceof NextResponse) return session;
  if ((await cookies()).get(VIEW_AS)?.value) return failure(403, 'You are viewing the portal as another role, so nothing was changed. Exit that view first.');
  const { id, status } = await request.json().catch(() => ({}));
  if (typeof id !== 'string' || !id || !CONTACT_STATUSES.includes(status)) return failure(400, 'Choose a status.');
  return callSheet({ action: 'mark', id, status, by: session.user.email || session.user.name || '' });
}
