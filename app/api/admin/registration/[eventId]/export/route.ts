import { NextResponse, type NextRequest } from 'next/server';
import { callBackend } from '@/lib/backendProxy';

interface Person { full_name?: string }

/** Everyone in one event with their documents, by name. People without a name come last. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const eventId = encodeURIComponent(decodeURIComponent((await params).eventId));
  const stay = encodeURIComponent(request.nextUrl.searchParams.get('accommodation') || 'all');
  const result = await callBackend(`/registration/admin/${eventId}/export?accommodation=${stay}`);
  if (result instanceof NextResponse) return result;
  const people = result.data.data;
  if (Array.isArray(people)) {
    (people as Person[]).sort((a, b) => {
      const [first, second] = [a.full_name?.trim() || '', b.full_name?.trim() || ''];
      return first && second ? first.localeCompare(second, 'en', { sensitivity: 'base', numeric: true }) : Number(!first) - Number(!second);
    });
  }
  return NextResponse.json(result.data, { status: result.status });
}
