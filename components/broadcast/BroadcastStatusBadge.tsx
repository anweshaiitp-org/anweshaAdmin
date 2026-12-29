import Badge, { type Tone } from '@/components/ui/Badge';
import type { BroadcastStatus } from '@/types/broadcast';

const STATES: Record<BroadcastStatus, [string, Tone]> = { DRAFT: ['Draft', 'neutral'], SENDING: ['Sending', 'brand'], SENT: ['Sent', 'good'], PARTIAL: ['Partly sent', 'wait'], FAILED: ['Failed', 'bad'] };

export default function BroadcastStatusBadge({ status }: { status?: BroadcastStatus }) {
  const [text, tone] = STATES[status || 'SENT'] || STATES.SENT;
  return <Badge tone={tone}>{text}</Badge>;
}
