import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ userId: string }> };
const path = async ({ params }: Context) => `/admin/users/${encodeURIComponent(decodeURIComponent((await params).userId))}`;

export const GET = async (_req: NextRequest, context: Context) => proxyToBackend(await path(context));
export const PUT = async (req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'PUT', body: await req.text() });
export const DELETE = async (_req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'DELETE' });
