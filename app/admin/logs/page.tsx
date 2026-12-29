'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiChevronRight, FiRadio } from 'react-icons/fi';
import { useDebounced } from '@/hooks/useDebounced';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchCloudWatchLogs } from '@/lib/logService';
import { errorText, plural } from '@/lib/format';
import { LogCategory, type LogEntry } from '@/types/logs';
import Badge, { words, type Tone } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, control, secondary } from '@/components/ui/styles';

const SERVICES = ['events', 'payment', 'registration', 'auth', 'admin', 'user', 'mailer', 'campus-ambassador'];
const RANGES: [number, string][] = [[15, 'Last 15 minutes'], [60, 'Last hour'], [360, 'Last 6 hours'], [1440, 'Last 24 hours'], [4320, 'Last 3 days']];
const LEVELS: Record<string, [string, Tone]> = { ERROR: ['Error', 'bad'], WARN: ['Warning', 'wait'], INFO: ['Info', 'neutral'] };
const LIVE_MS = 10_000;

const time = (value: string) => new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

export default function LogsPage() {
  const [level, setLevel] = useUrlState('level', 'ALL');
  const [category, setCategory] = useUrlState('category', 'ALL');
  const [service, setService] = useUrlState('service', 'ALL');
  const [minutes, setMinutes] = useUrlState('minutes', 60);
  const [search, setSearch] = useUrlState('q', '');
  const text = useDebounced(search, 500).trim();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [state, setState] = useState<'loading' | 'more' | 'ready'>('loading');
  const [error, setError] = useState('');
  const [open, setOpen] = useState<LogEntry | null>(null);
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
      const res = await fetchCloudWatchLogs({ category, service, level, search: text || undefined, startTime: since.current, limit: 100, nextToken: token });
      if (mine !== newest.current) return;
      setLogs((previous) => (token ? [...previous, ...(res.logs || [])] : res.logs || []));
      setNext(res.nextToken);
      setError('');
    } catch (err) {
      if (mine === newest.current) setError(errorText(err, 'The logs could not be loaded.'));
    }
    if (mine === newest.current) setState('ready');
  }, [category, service, level, text, minutes]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => { if (!document.hidden) void load(undefined, true); }, LIVE_MS);
    return () => clearInterval(timer);
  }, [live, load]);

  const select = (label: string, value: string | number, change: (value: string) => void, options: [string | number, string][]) => (
    <select aria-label={label} value={value} onChange={(event) => change(event.target.value)} className={`${control} min-w-0`}>{options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Logs" onRefresh={() => void load()} refreshing={state === 'loading'} actions={<IconButton icon={FiRadio} label={live ? 'Stop live updates' : 'Update every 10 seconds'} tone={live ? 'primary' : 'outline'} onClick={() => setLive(!live)} />} />
      <div className="flex flex-col gap-2 lg:flex-row">
        <SearchField value={search} onChange={setSearch} placeholder="Message, user, order or Anwesha ID" className="lg:max-w-xs" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {select('Level', level, setLevel, [['ALL', 'All levels'], ...Object.entries(LEVELS).map(([key, [name]]): [string, string] => [key, name])])}
          {select('Category', category, setCategory, [['ALL', 'All categories'], ...Object.values(LogCategory).map((item): [string, string] => [item, words(item)])])}
          {select('Service', service, setService, [['ALL', 'All services'], ...SERVICES.map((item): [string, string] => [`${item}-service`, words(item.replace('-', ' '))])])}
          {select('Time', minutes, (value) => setMinutes(Number(value)), RANGES)}
        </div>
      </div>
      <div className={`${card} overflow-hidden`}>
        {error && logs.length === 0 ? <ErrorState message={error} onRetry={() => void load()} compact /> : state === 'loading' ? <TableSkeleton /> : logs.length === 0 ? <EmptyState title="No logs match">Choose a longer time or fewer filters.</EmptyState> : (
          <ul className="divide-y divide-line">
            {logs.map((log, index) => {
              const [name, tone] = LEVELS[log.level] || LEVELS.INFO;
              const shown = open === log;
              return (
                <li key={`${log.timestamp}-${index}`}>
                  <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : log)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-surface-2/60">
                    <FiChevronRight size={15} aria-hidden className={`mt-0.5 shrink-0 text-ink-3 transition-transform ${shown ? 'rotate-90' : ''}`} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{log.message}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-3">
                        <Badge tone={tone}>{name}</Badge>
                        <span className="tabular-nums">{time(log.timestamp)}</span>
                        {log.service && <span>{log.service}</span>}
                        {log.category && <span>{words(log.category)}</span>}
                        {log.statusCode && <span>HTTP {log.statusCode}</span>}
                        {log.durationMs !== undefined && <span>{log.durationMs} ms</span>}
                      </span>
                    </span>
                  </button>
                  {shown && (
                    <div className="relative border-t border-line bg-surface-2/60 px-4 py-3">
                      <span className="absolute right-3 top-2"><CopyButton value={JSON.stringify(log.raw || log, null, 2)} label="Copy this entry" /></span>
                      <pre className="max-h-96 overflow-auto whitespace-pre-wrap pr-9 font-mono text-xs [overflow-wrap:anywhere]">{JSON.stringify(log.raw || log, null, 2)}</pre>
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
          <p role="status" className="text-sm text-ink-2">{error || plural(logs.length, 'entry', 'entries')}</p>
          {next && <button type="button" onClick={() => void load(next)} disabled={state === 'more'} className={secondary}>{state === 'more' ? 'Loading' : 'Load older'}</button>}
        </div>
      )}
    </div>
  );
}
