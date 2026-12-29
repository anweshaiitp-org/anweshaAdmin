import React, { useEffect, useRef } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import Badge, { IdCardStatus, words } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import { button } from '@/components/ui/styles';
import { clock, gateName, type Outcome, type Scan } from './scan';

const LOOK: Record<Outcome, { icon: React.ElementType; band: string }> = {
  allowed: { icon: FiCheckCircle, band: 'bg-emerald-600' },
  repeated: { icon: FiAlertTriangle, band: 'bg-amber-600' },
  denied: { icon: FiXCircle, band: 'bg-rose-600' },
};
const title = ({ outcome, action }: Scan) =>
  outcome === 'allowed' ? (action === 'ENTRY' ? 'Let in' : 'Exit saved') : outcome === 'repeated' ? 'Already scanned' : action === 'ENTRY' ? 'Do not let in' : 'Exit not saved';

/** The whole answer to one scan. The colour and the first line are enough to act on. */
export default function ScanResult({ scan, onNext }: { scan: Scan; onNext: () => void }) {
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => { next.current?.focus(); }, []);
  const { icon: Icon, band } = LOOK[scan.outcome];
  const { answer } = scan;
  const { user, pass } = answer;
  const events = answer.events || [];
  const stay = answer.accommodation ?? user?.has_accommodation;

  return (
    <div role="alertdialog" aria-label={title(scan)} className="motion-dialog absolute inset-0 z-10 flex flex-col bg-surface text-ink">
      <div className={`flex items-start gap-3 px-5 py-4 text-white ${band}`}>
        <Icon size={28} className="mt-0.5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-xl font-semibold">{title(scan)}</p>
          <p className="mt-0.5 text-sm">{answer.message}</p>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {user && (
          <>
            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="font-mono text-sm text-ink-2">{user.anwesha_id}</p>
            </div>
            <Details
              items={[
                { label: 'College', value: user.college },
                { label: 'ID card', value: <IdCardStatus value={user.id_card_status} /> },
                { label: 'Fest pass', value: pass?.label ? <>{pass.label}{pass.status && pass.status !== 'ACTIVE' && <Badge tone={pass.status === 'PAYMENT_DUE' ? 'wait' : 'bad'}>{words(pass.status)}</Badge>}</> : 'No pass' },
                { label: 'Stay', value: stay ? pass?.accommodation?.label || 'Booked' : 'No stay' },
                { label: 'Valid on', value: answer.valid_days?.map((item) => `Day ${item}`).join(', '), hidden: !answer.valid_days?.length },
                { label: 'Registered from', value: answer.registered_from?.join(', '), hidden: !answer.registered_from?.length },
                { label: 'Entered at', value: clock(answer.entered_at), hidden: !answer.entered_at },
              ]}
            />
            {events.length > 0 && (
              <div>
                <p className="text-xs text-ink-3">Events</p>
                <ul className="mt-1.5 divide-y divide-line rounded-lg border border-line">
                  {events.map((item) => (
                    <li key={item.event_id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className={item.closed ? 'text-ink-3 line-through' : ''}>{item.name}{item.team && <span className="block text-xs text-ink-3">{item.team}</span>}</span>
                      {item.closed ? <Badge tone="bad">Left</Badge> : item.today ? <Badge tone="good">Today</Badge> : <Badge>{item.day ? `Day ${item.day}` : 'No day set'}</Badge>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        <p className="text-xs text-ink-3">{gateName(scan.gate)}, {scan.action === 'ENTRY' ? 'entry' : 'exit'}, {clock(answer.timestamp || scan.at)}</p>
      </div>
      <div className="border-t border-line p-4">
        <button ref={next} type="button" onClick={onNext} className={`${button} h-12 w-full bg-accent text-base text-white sm:h-12`}>Scan next</button>
      </div>
    </div>
  );
}
