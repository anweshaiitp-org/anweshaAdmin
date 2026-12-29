import { NextResponse, type NextRequest } from 'next/server';
import { callBackend } from '@/lib/backendProxy';

interface Row { user_id: string; college_name?: string; collage_name?: string; college?: string; accomadation_selected?: boolean; accommodation_selected?: boolean }

/** The user list. Older records spell the college and stay fields differently, so both spellings are filled in. */
export async function GET(request: NextRequest) {
  const result = await callBackend(`/admin/users${request.nextUrl.search}`);
  if (result instanceof NextResponse) return result;
  if (result.status !== 200) return NextResponse.json(result.data, { status: result.status });
  const { success, data, nextKey } = result.data as { success: boolean; data?: Row[]; nextKey?: string };
  return NextResponse.json({
    success,
    users: (data || []).map((user) => {
      const college = user.college_name || user.collage_name || user.college || '';
      const stay = Boolean(user.accomadation_selected ?? user.accommodation_selected);
      return { ...user, id: user.user_id, college_name: college, collage_name: college, accomadation_selected: stay, accommodation_selected: stay };
    }),
    pagination: { limit: Number(request.nextUrl.searchParams.get('limit')) || 20, nextLastKey: nextKey },
  });
}
