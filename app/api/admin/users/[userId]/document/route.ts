import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

type Context = { params: Promise<{ userId: string }> };
const path = async ({ params }: Context) => `/admin/users/${encodeURIComponent(decodeURIComponent((await params).userId))}/document`;

/** A link to look at a document, or a link to upload one with ?mode=upload. */
export const GET = async (req: NextRequest, context: Context) => proxyToBackend(`${await path(context)}${req.nextUrl.search}`);
export const POST = async (req: NextRequest, context: Context) => proxyToBackend(await path(context), { method: 'POST', body: await req.text() });
