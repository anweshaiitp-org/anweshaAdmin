import { IdCardStatus } from '@/components/ui/Badge';

export default function IdCardStatusBadge({ status }: { status?: string | null; size?: string; className?: string; showIcon?: boolean }) {
  return <IdCardStatus value={status} />;
}
