import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = () => proxyToBackend('/admin/quick-links');
export const POST = async (req: NextRequest) => proxyToBackend('/admin/quick-links', { method: 'POST', body: await req.text() });
