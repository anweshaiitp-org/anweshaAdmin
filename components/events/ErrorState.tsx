import { ErrorState as State } from '@/components/ui/States';

export default function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="rounded-lg border border-line bg-surface"><State message={message} onRetry={onRetry} compact /></div>;
}
