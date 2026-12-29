import { proxyToBackend } from '@/lib/backendProxy';

export function GET() {
  return proxyToBackend('/registration/admin/stats');
}
