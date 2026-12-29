import type { LogsResponse } from '@/types/logs';

export interface LogFilters {
  service?: string;
  level?: string;
  search?: string;
  startTime?: number;
  limit?: number;
  nextToken?: string;
  /** With the line that marks the start of each request. */
  everything?: boolean;
}

export async function fetchCloudWatchLogs(filters: LogFilters): Promise<LogsResponse> {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) if (value && value !== 'ALL') query.set(name, String(value));
  const res = await fetch(`/api/admin/logs?${query}`, { cache: 'no-store' });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw new Error(body?.message || body?.error || 'The logs could not be read.');
  return body;
}
