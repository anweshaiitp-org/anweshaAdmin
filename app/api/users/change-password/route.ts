import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const PUT = async (req: NextRequest) => proxyToBackend('/users/change-password', { method: 'PUT', body: await req.text() });
