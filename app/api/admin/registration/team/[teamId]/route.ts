import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ teamId: string }> };
const path = async ({ params }: Context) => `/registration/team/${encodeURIComponent((await params).teamId)}`;

export async function GET(_request: NextRequest, context: Context) {
  return proxyToBackend(await path(context));
}
