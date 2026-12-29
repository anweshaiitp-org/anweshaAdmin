import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = (req: NextRequest) => proxyToBackend(`/users/profile/upload-url${req.nextUrl.search}`);
