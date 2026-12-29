'use client';

import React, { use, useCallback } from 'react';
import type { Broadcast } from '@/types/broadcast';
import { useAccess } from '@/context/AccessContext';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchBroadcast } from '@/lib/broadcastService';
import BroadcastEditor from '@/components/broadcast/BroadcastEditor';
import SentBroadcast from '@/components/broadcast/SentBroadcast';
import BackLink from '@/components/ui/BackLink';
import { ErrorState, PageSkeleton } from '@/components/ui/States';

export default function BroadcastPage({ params }: { params: Promise<{ broadcastId: string }> }) {
  const { broadcastId } = use(params);
  const { can } = useAccess();
  const load = useCallback(() => fetchBroadcast(broadcastId), [broadcastId]);
  const { data, error, loading, reload } = useFestResource<Broadcast>(load, true, 'The broadcast could not be loaded.');

  if (!data) return error ? <div className="space-y-4"><BackLink parent="/admin/broadcast/list" label="Back to broadcasts" /><ErrorState message={error} onRetry={reload} /></div> : <PageSkeleton />;
  return data.status === 'DRAFT' && can('broadcast:update')
    ? <BroadcastEditor key={broadcastId} saved={data} />
    : <SentBroadcast item={data} onRefresh={reload} refreshing={loading} />;
}
