import { count } from '@/lib/format';

/** How much of a limit is used, as numbers and as a bar. */
export default function Meter({ used, total, label }: { used: number; total: number; label: string }) {
  const share = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  return (
    <div className="min-w-32" data-tip={`${label}: ${share}% used`}>
      <span className="text-sm tabular-nums"><span className="font-semibold">{count(used)}</span> <span className="text-ink-3">of {count(total)}</span></span>
      <span role="img" aria-label={`${share}% used`} className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-2">
        <span className={`motion-grow block h-full rounded-full ${share >= 100 ? 'bg-rose-500' : share >= 80 ? 'bg-amber-500' : 'bg-accent'}`} style={{ width: `${share}%` }} />
      </span>
    </div>
  );
}
