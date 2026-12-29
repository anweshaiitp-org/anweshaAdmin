export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  service?: string;
  category?: string;
  message: string;
  /** The same for every entry that one request wrote. */
  requestId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  /** What the caller was told when the request was refused. */
  reason?: string;
  userId?: string;
  anweshaId?: string;
  role?: string;
  error?: { message?: string } | null;
  raw: string;
}

export interface LogsResponse {
  success: boolean;
  message?: string;
  count: number;
  /** A part of CloudWatch did not answer in time. */
  incomplete?: boolean;
  nextToken?: string | null;
  logs: LogEntry[];
}
