import { EmptyState } from '@/components/ui/States';

export default function EmptyOrders({ title, hint }: { title: string; hint?: string }) {
  return <EmptyState title={title}>{hint}</EmptyState>;
}
