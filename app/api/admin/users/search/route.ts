import { NextResponse, type NextRequest } from 'next/server';
import { callBackend } from '@/lib/backendProxy';

export async function GET(request: NextRequest) {
  const result = await callBackend(`/users/search${request.nextUrl.search}`);
  if (result instanceof NextResponse) return result;
  if (result.status !== 200) return NextResponse.json(result.data, { status: result.status });
  const { success, count, data, nextKey } = result.data as { success: boolean; count?: number; data?: { user_id: string }[]; nextKey?: string };
  return NextResponse.json({
    success,
    count,
    users: (data || []).map((user) => ({ ...user, id: user.user_id })),
    pagination: { limit: Number(request.nextUrl.searchParams.get('limit')) || 20, nextLastKey: nextKey },
  });
}
