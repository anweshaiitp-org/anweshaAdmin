import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ linkId: string }> };
const path = async ({ params }: Context) => `/admin/quick-links/${encodeURIComponent((await params).linkId)}`;

export const PUT = async (req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'PUT', body: await req.text() });
export const DELETE = async (_req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'DELETE' });
