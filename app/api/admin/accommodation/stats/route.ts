import { proxyToBackend } from '@/lib/backendProxy';

export function GET() {
  return proxyToBackend('/admin/accommodation/stats');
}
