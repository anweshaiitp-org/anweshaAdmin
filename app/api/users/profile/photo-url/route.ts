import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = (req: NextRequest) => proxyToBackend(`/users/profile/photo-url${req.nextUrl.search}`);
