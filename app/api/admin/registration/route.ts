import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = (req: NextRequest) => proxyToBackend(`/registration/admin${req.nextUrl.search}`);
export const PUT = async (req: NextRequest) => proxyToBackend('/registration/admin', { method: 'PUT', body: await req.text() });
export const DELETE = async (req: NextRequest) => proxyToBackend(`/registration/admin${req.nextUrl.search}`, { method: 'DELETE', body: await req.text() });
