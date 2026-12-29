import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ roleId: string }> };
const path = async ({ params }: Context) => `/admin/roles/${encodeURIComponent(decodeURIComponent((await params).roleId))}`;

export const GET = async (_req: NextRequest, context: Context) => proxyToBackend(await path(context));
export const PUT = async (req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'PUT', body: await req.text() });
export const DELETE = async (_req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'DELETE' });
