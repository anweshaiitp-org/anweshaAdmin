import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

/** Reading several log groups takes a while, so this waits as long as the backend itself may run. */
export const GET = (req: NextRequest) => proxyToBackend(`/admin/logs${req.nextUrl.search}`);
