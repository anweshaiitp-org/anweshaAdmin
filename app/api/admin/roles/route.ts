import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = (req: NextRequest) => proxyToBackend(`/admin/roles${req.nextUrl.search}`);
export const POST = async (req: NextRequest) => proxyToBackend('/admin/roles', { method: 'POST', body: await req.text() });
