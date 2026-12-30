import { ErrorState as State } from '@/components/ui/States';

export default function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="rounded-2xl border border-line bg-surface shadow-card"><State message={message} onRetry={onRetry} compact /></div>;
}
