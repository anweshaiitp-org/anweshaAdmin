'use client';

import React, { useRef, useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiSave, FiSend } from 'react-icons/fi';
import type { Broadcast, BroadcastDraft, EmailContent } from '@/types/broadcast';
import { useAccess } from '@/context/AccessContext';
import { useAuth } from '@/context/AuthContext';
import { useKeptState } from '@/hooks/useKeptState';
import { StillSending, audienceName, countRecipients, draftOf, draftProblem, emptyDraft, saveDraft, sendBroadcast } from '@/lib/broadcastService';
import { errorText } from '@/lib/format';
import BackLink from '@/components/ui/BackLink';
import Field from '@/components/ui/Field';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { control } from '@/components/ui/styles';
import DesignEditor, { type DesignHandle } from './DesignEditor';
import Recipients from './Recipients';
import SendDialog from './SendDialog';

const LIST = '/admin/broadcast/list';

/** Writes a new email, or goes on with a saved draft. */
export default function BroadcastEditor({ saved }: { saved?: Broadcast }) {
  const router = useRouter();
  const { can } = useAccess();
  const { isDarkMode } = useAuth();
  const id = saved?.broadcast_id;
  // Null means: nothing changed yet. What is written stays when another page is opened.
  const [edits, setEdits] = useKeptState<BroadcastDraft | null>(`broadcast-${id || 'new'}`, null);
  const draft = edits || (saved ? draftOf(saved) : emptyDraft());
  const [start] = useState(draft.design);
  const [busy, setBusy] = useState<'save' | 'count' | 'send' | null>(null);
  const [ready, setReady] = useState<{ content: EmailContent; people: number } | null>(null);
  const editor = useRef<DesignHandle>(null);
  useUnsaved(edits !== null && busy === null, { kept: true });

  const change = (update: Partial<BroadcastDraft>) => setEdits((previous) => ({ ...(previous || (saved ? draftOf(saved) : emptyDraft())), ...update }));
  const read = () => (editor.current ? editor.current.read() : Promise.reject(new Error('The email editor is still loading.')));
  const leave = () => { setEdits(null); router.push(LIST); };

  const save = async () => {
    if (!draft.subject.trim()) { toast.error('Enter a subject.'); return; }
    setBusy('save');
    try {
      await saveDraft(id, draft, await read());
      toast.success('Draft saved.');
      leave();
    } catch (error) {
      toast.error(errorText(error, 'The draft could not be saved.'));
      setBusy(null);
    }
  };

  const review = async () => {
    const problem = draftProblem(draft);
    if (problem) { toast.error(problem); return; }
    setBusy('count');
    try {
      const content = await read();
      setReady({ content, people: await countRecipients(id, draft, content) });
    } catch (error) {
      toast.error(errorText(error, 'The people could not be counted.'));
    } finally {
      setBusy(null);
    }
  };

  const send = async () => {
    if (!ready) return;
    setBusy('send');
    try {
      toast.success(await sendBroadcast(id, draft, ready.content));
      leave();
    } catch (error) {
      toast.error(errorText(error, 'The broadcast could not be sent.'), { duration: 9000 });
      if (error instanceof StillSending) { leave(); return; }
      setBusy(null);
    }
  };

  const maySend = can(id ? 'broadcast:update' : 'broadcast:send');
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2">
        <BackLink parent={LIST} label="Back to broadcasts" />
        <div className="min-w-0 flex-1">
          <PageHeader
            title={id ? 'Edit draft' : 'New broadcast'}
            actions={maySend && (
              <>
                <IconButton icon={FiSave} label="Save draft" onClick={() => void save()} disabled={busy !== null} />
                <IconButton icon={FiSend} label={busy === 'count' ? 'Counting people' : 'Review and send'} tone="primary" showLabel onClick={() => void review()} disabled={busy !== null} />
              </>
            )}
          />
        </div>
      </div>
      <Section title="People and subject">
        <div className="space-y-4">
          <Recipients draft={draft} onChange={change} />
          <Field title="Subject" needed><input value={draft.subject} onChange={(event) => change({ subject: event.target.value })} className={`${control} w-full`} /></Field>
        </div>
      </Section>
      <DesignEditor ref={editor} start={start} dark={isDarkMode} onChange={(design) => change({ design })} />
      {ready && <SendDialog subject={draft.subject} audience={audienceName(draft.audience, draft.role)} people={ready.people} busy={busy === 'send'} onClose={() => setReady(null)} onSend={() => void send()} />}
    </div>
  );
}
