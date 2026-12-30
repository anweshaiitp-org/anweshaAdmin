'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { FiAlertTriangle, FiArrowRight, FiCheckCircle, FiLogIn, FiLogOut, FiUsers, FiXCircle } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { useKeptState } from '@/hooks/useKeptState';
import { useUrlState } from '@/hooks/useUrlState';
import { count } from '@/lib/format';
import ScanResult from '@/components/scanner/ScanResult';
import { clock, gateName, outcomeOf, playOutcome, type Action, type Gate, type Outcome, type Scan, type ScanAnswer } from '@/components/scanner/scan';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { EmptyState } from '@/components/ui/States';
import { control, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

type GateCounts = Record<string, { inside: number; outside: number; totalEntries: number }>;
const SAME_CODE_MS = 3000;
const KEPT_SCANS = 30;
const MARK: Record<Outcome, [React.ElementType, string]> = {
  allowed: [FiCheckCircle, 'text-emerald-600 dark:text-emerald-400'],
  repeated: [FiAlertTriangle, 'text-amber-600 dark:text-amber-400'],
  denied: [FiXCircle, 'text-rose-600 dark:text-rose-400'],
};

export default function GateScannerPage() {
  const { can } = useAccess();
  const [savedGate, setGate] = useUrlState('gate', 'MAIN_GATE');
  const [savedAction, setAction] = useUrlState('mode', 'ENTRY');
  const gate: Gate = savedGate === 'FEST_ARENA' ? 'FEST_ARENA' : 'MAIN_GATE';
  const action: Action = savedAction === 'EXIT' ? 'EXIT' : 'ENTRY';
  const [scans, setScans] = useKeptState<Scan[]>('scans', []);
  const [shown, setShown] = useState<Scan | null>(null);
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState<GateCounts | null>(null);
  const [typed, setTyped] = useState('');
  const [camera, setCamera] = useState('');
  const last = useRef({ code: '', at: 0 });
  const working = useRef(false);
  const mayType = can('gate:manual_entry');

  const loadCounts = useCallback(async () => {
    const data = await fetch('/api/gate/stats').then((res) => res.json()).catch(() => null);
    if (data?.success) setCounts(data.gateStats);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
    void loadCounts();
    const timer = setInterval(() => { if (!document.hidden) void loadCounts(); }, 15_000);
    return () => clearInterval(timer);
  }, [loadCounts]);

  const check = async (code: string) => {
    const token = code.trim();
    if (!token || working.current || (last.current.code === token && Date.now() - last.current.at < SAME_CODE_MS)) return;
    working.current = true;
    setBusy(true);
    let status = 0;
    let answer: ScanAnswer;
    try {
      const res = await fetch('/api/gate/pass-scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, gate_id: gate, action }) });
      status = res.status;
      answer = await res.json();
      answer.message ||= 'The server gave no reason.';
    } catch {
      answer = { success: false, message: 'The server cannot be reached. Check the internet and scan again.' };
    }
    const scan: Scan = { id: Date.now(), at: new Date().toISOString(), gate, action, outcome: outcomeOf(status, answer), answer };
    playOutcome(scan.outcome);
    setShown(scan);
    setScans((previous) => [scan, ...previous].slice(0, KEPT_SCANS));
    setTyped('');
    last.current = { code: token, at: Date.now() };
    working.current = false;
    setBusy(false);
    void loadCounts();
  };
  const next = () => {
    last.current.at = Date.now();
    setShown(null);
  };

  const now = counts?.[gate];
  return (
    <div className="space-y-5">
      <PageHeader title="Gate scanner" actions={can('users:read') && <IconButton icon={FiUsers} label="Who is inside" href={`/admin/gate/attendees?gate=${gate}`} />} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Select aria-label="Gate" value={gate} onChange={(event) => setGate(event.target.value)} className="min-w-0 flex-1"><option value="MAIN_GATE">Main gate</option><option value="FEST_ARENA">Fest arena</option></Select>
            <div role="group" aria-label="Direction" className="flex rounded-lg border border-line-strong p-0.5">
              {([['ENTRY', 'Entry', FiLogIn, 'bg-accent text-white'], ['EXIT', 'Exit', FiLogOut, 'bg-amber-600 text-white']] as const).map(([value, label, Icon, active]) => (
                <button key={value} type="button" aria-pressed={action === value} onClick={() => setAction(value)} className={`flex items-center gap-1.5 rounded-md px-3.5 text-sm font-medium ${action === value ? active : 'text-ink-2 hover:text-ink'}`}><Icon size={15} aria-hidden /> {label}</button>
              ))}
            </div>
          </div>
          <div className={`relative h-[62dvh] min-h-80 overflow-hidden rounded-xl border-2 bg-black ${action === 'EXIT' ? 'border-amber-600' : 'border-accent'}`}>
            <Scanner
              paused={Boolean(shown) || busy}
              allowMultiple
              scanDelay={350}
              onScan={(codes) => { setCamera(''); if (codes[0]) void check(codes[0].rawValue); }}
              onError={() => setCamera('The camera cannot be used. Allow it for this site in the browser settings.')}
              components={{ finder: false }}
              styles={{ container: { width: '100%', height: '100%' }, video: { objectFit: 'cover' } }}
            />
            {!shown && (
              <>
                <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="h-56 w-56 rounded-2xl border-2 border-white/80 shadow-[0_0_0_100vmax_rgb(0_0_0/0.35)]" /></div>
                <p role="status" className="absolute inset-x-4 bottom-4 text-center text-sm font-medium text-white">{camera || (busy ? 'Checking the ticket' : `${gateName(gate)}, ${action === 'ENTRY' ? 'entry' : 'exit'}: point at the QR code`)}</p>
              </>
            )}
            {shown && <ScanResult scan={shown} onNext={next} />}
          </div>
          {mayType && (
            <form onSubmit={(event) => { event.preventDefault(); void check(typed); }} className="flex gap-2">
              <input aria-label="Anwesha ID" placeholder="Or type the Anwesha ID" value={typed} onChange={(event) => setTyped(event.target.value)} className={`${control} min-w-0 flex-1 font-mono`} />
              <button type="submit" disabled={!typed.trim() || busy} className={secondary}>Check <FiArrowRight size={15} /></button>
            </form>
          )}
        </div>
        <div className="space-y-5">
          <Stats loading={!counts} items={[{ label: 'Inside', value: count(now?.inside) }, { label: 'Left', value: count(now?.outside) }]} />
          <Section title="Last scans" flush action={scans.length > 0 && <button type="button" onClick={() => setScans([])} className="text-sm font-medium text-ink-2 hover:text-ink">Clear</button>}>
            {scans.length === 0 ? <EmptyState title="Nothing scanned yet" /> : (
              <ul className="max-h-96 divide-y divide-line overflow-y-auto">
                {scans.map((scan) => {
                  const [Icon, tone] = MARK[scan.outcome];
                  return (
                    <li key={scan.id}>
                      <button type="button" onClick={() => setShown(scan)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2">
                        <Icon size={16} className={`shrink-0 ${tone}`} aria-label={scan.outcome} />
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{scan.answer.user?.name || 'Unknown ticket'}</span><span className="block text-xs text-ink-3">{gateName(scan.gate)}, {scan.action === 'ENTRY' ? 'entry' : 'exit'}</span></span>
                        <span className="text-xs tabular-nums text-ink-3">{clock(scan.at)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
