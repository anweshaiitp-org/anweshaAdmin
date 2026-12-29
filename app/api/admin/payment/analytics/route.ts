import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backendProxy';

export const GET = (req: NextRequest) => proxyToBackend(`/payment/admin/analytics${req.nextUrl.search}`);
