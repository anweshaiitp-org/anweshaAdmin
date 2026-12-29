import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = () => proxyToBackend('/users/profile');
export const PUT = async (req: NextRequest) => proxyToBackend('/users/profile', { method: 'PUT', body: await req.text() });
