'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiSend } from 'react-icons/fi';
import type { Broadcast } from '@/types/broadcast';
import { useAccess } from '@/context/AccessContext';
import { StillSending, audienceName, countRecipients, draftOf, sendBroadcast } from '@/lib/broadcastService';
import { count, dayTime, errorText } from '@/lib/format';
import BackLink from '@/components/ui/BackLink';
import Details from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { EmptyState } from '@/components/ui/States';
import BroadcastStatusBadge from './BroadcastStatusBadge';
import SendDialog from './SendDialog';

/** A broadcast that has gone out: what it said, who got it, and a way to send it again. */
export default function SentBroadcast({ item, onRefresh, refreshing }: { item: Broadcast; onRefresh: () => void; refreshing: boolean }) {
  const { can } = useAccess();
  const [people, setPeople] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const draft = draftOf(item);
  const content = { html: item.htmlContent || '', design: item.unlayerDesign };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      toast.error(errorText(error, 'The broadcast could not be sent.'), { duration: 9000 });
      if (error instanceof StillSending) { setPeople(null); onRefresh(); }
    } finally {
      setBusy(false);
    }
  };
  const review = () => run(async () => setPeople(await countRecipients(item.broadcast_id, draft, content)));
  const send = () => run(async () => {
    toast.success(await sendBroadcast(item.broadcast_id, draft, content));
    setPeople(null);
    onRefresh();
  });

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2">
        <BackLink parent="/admin/broadcast/list" label="Back to broadcasts" />
        <div className="min-w-0 flex-1">
          <PageHeader
            title={item.subject || 'No subject'}
            onRefresh={onRefresh}
            refreshing={refreshing}
            actions={can('broadcast:update') && item.status !== 'DRAFT' && <IconButton icon={FiSend} label="Send again" onClick={() => void review()} disabled={busy || item.status === 'SENDING' || !item.htmlContent} />}
          />
        </div>
      </div>
      <Section title="Delivery" action={<BroadcastStatusBadge status={item.status} />}>
        <Details
          items={[
            { label: 'To', value: audienceName(item.audience, item.target_role) },
            { label: 'People', value: count(item.target_count) },
            { label: 'Emails sent', value: item.sent_count === undefined ? undefined : count(item.sent_count) },
            { label: 'Failed', value: item.failed_count === undefined ? undefined : count(item.failed_count) },
            { label: 'Written on', value: dayTime(item.created_at) },
            { label: 'Finished on', value: dayTime(item.completed_at) },
            { label: 'Sent by', value: item.sent_by, copy: item.sent_by },
          ]}
        />
      </Section>
      <Section title="Email" flush>
        {/* No scripts and no access to this page: the email is shown, never run */}
        {item.htmlContent ? <iframe title="The email as it was sent" sandbox="" srcDoc={item.htmlContent} className="h-[70dvh] w-full bg-white" /> : <EmptyState title="The text of this email was not kept" />}
      </Section>
      {people !== null && <SendDialog again subject={item.subject} audience={audienceName(item.audience, item.target_role)} people={people} busy={busy} onClose={() => setPeople(null)} onSend={() => void send()} />}
    </div>
  );
}
