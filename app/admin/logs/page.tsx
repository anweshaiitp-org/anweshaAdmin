'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiChevronRight, FiRadio } from 'react-icons/fi';
import { useDebounced } from '@/hooks/useDebounced';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchCloudWatchLogs } from '@/lib/logService';
import { errorText, plural } from '@/lib/format';
import type { LogEntry } from '@/types/logs';
import Badge, { words, type Tone } from '@/components/ui/Badge';
import Details, { CopyButton } from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

const SERVICES: [string, string][] = [
  ['auth-service', 'Sign-in'], ['user-service', 'Users'], ['admin-service', 'Admin'], ['events-service', 'Events'], ['registration-service', 'Registrations'], ['payment-service', 'Payments'],
  ['fest-service', 'Fest and orders'], ['accommodation-service', 'Accommodation'], ['campus-ambassador-service', 'Campus Ambassadors'], ['social-icon-service', 'Social Icons'], ['mailer-service', 'Emails'],
];
const RANGES: [number, string][] = [[15, 'Last 15 minutes'], [60, 'Last hour'], [360, 'Last 6 hours'], [1440, 'Last 24 hours'], [4320, 'Last 3 days'], [10080, 'Last 7 days']];
const LEVELS: Record<string, [string, Tone]> = { ERROR: ['Error', 'bad'], WARN: ['Warning', 'wait'], INFO: ['Info', 'neutral'] };
const LIVE_MS = 30_000;
const REQUEST_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** The request where there is one, else what the entry says. */
const headline = (log: LogEntry) => (log.path && log.statusCode ? `${log.method || ''} ${log.path}`.trim() : log.message);
const cause = (log: LogEntry) => log.reason || log.error?.message || (log.path && log.statusCode ? '' : undefined);
const pretty = (raw: string) => { try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; } };

const time = (value: string) => new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

export default function LogsPage() {
  const [level, setLevel] = useUrlState('level', 'ALL');
  const [service, setService] = useUrlState('service', 'ALL');
  const [minutes, setMinutes] = useUrlState('minutes', 60);
  const [search, setSearch] = useUrlState('q', '');
  const text = useDebounced(search, 500).trim();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [state, setState] = useState<'loading' | 'more' | 'ready'>('loading');
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');
  const [incomplete, setIncomplete] = useState(false);
  const [live, setLive] = useState(false);
  const newest = useRef(0);
  const since = useRef(0);

  const load = useCallback(async (token?: string, quiet = false) => {
    newest.current += 1;
    const mine = newest.current;
    if (!quiet) setState(token ? 'more' : 'loading');
    // The next part must ask about the same span of time as the first
    if (!token) since.current = Date.now() - minutes * 60_000;
    try {
      const res = await fetchCloudWatchLogs({ service, level, search: text, startTime: since.current, limit: 100, nextToken: token, everything: REQUEST_ID.test(text) });
      if (mine !== newest.current) return;
      setLogs((previous) => (token ? [...previous, ...(res.logs || [])] : res.logs || []));
      setNext(res.nextToken || undefined);
      setIncomplete(Boolean(res.incomplete));
      setError('');
    } catch (err) {
      if (mine === newest.current) setError(errorText(err, 'The logs could not be loaded.'));
    }
    if (mine === newest.current) setState('ready');
  }, [service, level, text, minutes]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => { if (!document.hidden) void load(undefined, true); }, LIVE_MS);
    return () => clearInterval(timer);
  }, [live, load]);

  const errors = logs.filter((log) => log.level === 'ERROR').length;
  const warnings = logs.filter((log) => log.level === 'WARN').length;

  const select = (label: string, value: string | number, change: (value: string) => void, options: [string | number, string][]) => (
    <Select aria-label={label} value={value} onChange={(event) => change(event.target.value)} className="min-w-0">{options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</Select>
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Logs" onRefresh={() => void load()} refreshing={state === 'loading'} actions={<IconButton icon={FiRadio} label={live ? 'Stop live updates' : 'Update every 30 seconds'} tone={live ? 'primary' : 'outline'} onClick={() => setLive(!live)} />} />
      <div className="flex flex-col gap-2 lg:flex-row">
        <SearchField value={search} onChange={setSearch} placeholder="Address, Anwesha ID, order or request ID" className="lg:max-w-xs" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {select('Level', level, setLevel, [['ALL', 'All levels'], ...Object.entries(LEVELS).map(([key, [name]]): [string, string] => [key, name])])}
          {select('Service', service, setService, [['ALL', 'All services'], ...SERVICES])}
          {select('Time', minutes, (value) => setMinutes(Number(value)), RANGES)}
        </div>
      </div>
      <div className={`${card} overflow-hidden`}>
        {error && logs.length === 0 ? <ErrorState message={error} onRetry={() => void load()} compact /> : state === 'loading' ? <TableSkeleton /> : logs.length === 0 ? <EmptyState title="No logs match">Choose a longer time or fewer filters.</EmptyState> : (
          <ul className="divide-y divide-line">
            {logs.map((log) => {
              const [name, tone] = LEVELS[log.level] || LEVELS.INFO;
              const shown = open === log.id;
              return (
                <li key={log.id}>
                  <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? '' : log.id)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-surface-2/60">
                    <FiChevronRight size={15} aria-hidden className={`mt-0.5 shrink-0 text-ink-3 transition-transform ${shown ? 'rotate-90' : ''}`} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]">{headline(log)}</span>
                      {cause(log) && <span className="line-clamp-2 text-sm text-ink-2 [overflow-wrap:anywhere]">{cause(log)}</span>}
                      <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-3">
                        <Badge tone={tone}>{log.statusCode ? `${name} ${log.statusCode}` : name}</Badge>
                        <span className="tabular-nums">{time(log.timestamp)}</span>
                        {log.service && <span>{SERVICES.find(([key]) => key === log.service)?.[1] || log.service}</span>}
                        {log.anweshaId && <span className="font-mono">{log.anweshaId}</span>}
                        {log.durationMs !== undefined && <span className="tabular-nums">{log.durationMs} ms</span>}
                      </span>
                    </span>
                  </button>
                  {shown && (
                    <div className="space-y-4 border-t border-line bg-surface-2/60 px-4 py-4">
                      <Details
                        items={[
                          { label: 'Message', value: log.message },
                          { label: 'Request ID', value: log.requestId && <span className="font-mono text-xs">{log.requestId}</span>, copy: log.requestId },
                          { label: 'Anwesha ID', value: log.anweshaId, copy: log.anweshaId, hidden: !log.anweshaId },
                          { label: 'Role', value: words(log.role), hidden: !log.role },
                        ]}
                      />
                      {log.requestId && text !== log.requestId && (
                        <button type="button" onClick={() => { setLevel('ALL'); setService('ALL'); setSearch(log.requestId || ''); }} className={secondary}>Show the whole request</button>
                      )}
                      <div className="relative">
                        <span className="absolute right-1 top-1"><CopyButton value={pretty(log.raw)} label="Copy this entry" /></span>
                        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-surface p-3 pr-10 font-mono text-xs [overflow-wrap:anywhere]">{pretty(log.raw)}</pre>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {logs.length > 0 && state !== 'loading' && (
        <div className="flex items-center justify-between gap-3">
          <p role="status" className="text-sm text-ink-2">{error || [plural(logs.length, 'entry', 'entries'), errors && plural(errors, 'error'), warnings && plural(warnings, 'warning')].filter(Boolean).join(', ')}{incomplete && !error && '. Some are missing, because CloudWatch was too slow. Choose a shorter time.'}</p>
          {next && <button type="button" onClick={() => void load(next)} disabled={state === 'more'} className={secondary}>{state === 'more' ? 'Loading' : 'Load older'}</button>}
        </div>
      )}
    </div>
  );
}
