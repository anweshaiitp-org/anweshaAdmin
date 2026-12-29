'use client';

import React, { useState } from 'react';
import { FiCheck, FiDownload, FiEye, FiEyeOff, FiMail, FiMaximize2, FiUpload, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAccess } from '@/context/AccessContext';
import { fetchDocumentUrl, requestIdCard, verifyIdCard } from '@/lib/userService';
import { errorText } from '@/lib/format';
import { maskAadhaar } from '@/lib/mask';
import type { FullProfile } from '@/types/profile';
import { IdCardStatus } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';
import { useConfirm } from '@/components/ui/useConfirm';
import { area, button, primary, secondary } from '@/components/ui/styles';

type Kind = 'college_id' | 'aadhar_id';

export default function DocumentsSection({ profile, onChanged }: { profile: FullProfile; onChanged: () => void }) {
  const { can } = useAccess();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<{ title: string; url: string } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [confirm, confirmDialog] = useConfirm();
  const status = (profile.id_card_status || '').toUpperCase();
  const onlyAadhaar = profile.id_card_type === 'AADHAR';
  const aadhaar = profile.aadhar_id_number || (onlyAadhaar ? profile.id_card_number : '') || '';

  const documents = [
    { kind: 'college_id' as Kind, title: 'College ID', number: (profile.college_id_number || (!onlyAadhaar && profile.id_card_number) || '') as string, exists: Boolean(profile.college_id_card) && !(onlyAadhaar && !profile.college_id_number) },
    { kind: 'aadhar_id' as Kind, title: 'Aadhaar', number: aadhaar, exists: Boolean(profile.aadhar_card) },
  ];

  const work = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(errorText(err, fallback));
    } finally {
      setBusy(false);
    }
  };
  const view = (kind: Kind, title: string) => work(async () => setOpen({ title, url: (await fetchDocumentUrl(profile.user_id, kind, 'view')).url }), 'The document could not be opened.');
  const download = (kind: Kind) => work(async () => {
    const link = document.createElement('a');
    link.href = (await fetchDocumentUrl(profile.user_id, kind, 'download')).url;
    link.rel = 'noopener';
    link.click();
  }, 'The document could not be downloaded.');
  const decide = (action: 'APPROVE' | 'REJECT') => work(async () => {
    const res = await verifyIdCard(profile.user_id, action === 'REJECT' ? { action, reject_reason: reason.trim() } : { action });
    toast.success(res.message || (action === 'APPROVE' ? 'ID approved.' : 'ID rejected.'));
    setRejecting(false);
    setReason('');
    onChanged();
  }, 'The decision could not be saved.');
  const request = async () => {
    const again = Boolean(status) && status !== 'NOT_UPLOADED' && status !== 'NOT_REQUIRED';
    const yes = await confirm({ title: again ? 'Ask for the documents again?' : 'Ask for the documents?', body: again ? 'They get an email to upload new documents. The present check no longer counts.' : 'They get an email with a link to upload both documents.', action: 'Send email', safe: true });
    if (yes) await work(async () => { const res = await requestIdCard(profile.user_id); toast.success(res.message || 'Email sent.'); onChanged(); }, 'The email could not be sent.');
  };

  const actions = (
    <span className="flex items-center gap-1">
      <IdCardStatus value={status} />
      {can('id_card:request') && <IconButton icon={FiMail} label="Ask for the documents by email" tone="plain" onClick={() => void request()} disabled={busy} />}
      {can('id_card:verify') && <IconButton icon={FiUpload} label="Upload documents for this person" tone="plain" href={`/admin/users/${encodeURIComponent(profile.user_id)}/upload-document`} />}
    </span>
  );

  return (
    <Section title="ID documents" action={actions}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {documents.map((item) => {
          const hidden = item.kind === 'aadhar_id' && !revealed;
          return (
            <li key={item.kind} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-ink-2">
                  {item.number ? (hidden ? maskAadhaar(item.number) : item.number) : 'No number'}
                  {item.kind === 'aadhar_id' && item.number && (
                    <button type="button" onClick={() => setRevealed((value) => !value)} aria-label={revealed ? 'Hide the number' : 'Show the whole number'} data-tip={revealed ? 'Hide' : 'Show the whole number'} className="inline-flex h-6 w-6 items-center justify-center text-ink-3 hover:text-ink">{revealed ? <FiEyeOff size={13} /> : <FiEye size={13} />}</button>
                  )}
                </p>
              </div>
              {item.exists
                ? can('documents:read') && <span className="flex"><IconButton icon={FiMaximize2} label={`Open ${item.title}`} tone="plain" onClick={() => void view(item.kind, item.title)} disabled={busy} /><IconButton icon={FiDownload} label={`Download ${item.title}`} tone="plain" onClick={() => void download(item.kind)} disabled={busy} /></span>
                : <span className="text-xs text-ink-3">Not uploaded</span>}
            </li>
          );
        })}
      </ul>

      {status === 'UPLOADED' && can('id_card:verify') && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">Open both documents, then decide. Approving also sends the ticket when there is one.</p>
          <div className="flex gap-2">
            <button type="button" className={secondary} onClick={() => setRejecting(true)} disabled={busy}><FiX size={15} /> Reject</button>
            <button type="button" className={primary} onClick={() => void decide('APPROVE')} disabled={busy}><FiCheck size={15} /> Approve</button>
          </div>
        </div>
      )}

      {open && (
        <Dialog wide title={open.title} description={profile.full_name} onClose={() => setOpen(null)} footer={<a href={open.url} target="_blank" rel="noopener noreferrer" className={secondary}>Open in a new tab</a>}>
          {/\.pdf(\?|$)/i.test(open.url)
            ? <iframe src={open.url} title={open.title} className="h-[65vh] w-full rounded-lg border border-line" />
            // eslint-disable-next-line @next/next/no-img-element -- a signed address that changes every time
            : <img src={open.url} alt={open.title} className="mx-auto max-h-[70vh] rounded-lg" />}
        </Dialog>
      )}
      {rejecting && (
        <Dialog
          title="Reject the documents?"
          description="They get an email with your reason and a link to upload new ones."
          onClose={() => setRejecting(false)}
          busy={busy}
          footer={
            <>
              <button type="button" className={secondary} onClick={() => setRejecting(false)} disabled={busy}>Cancel</button>
              <button type="button" className={`${button} bg-rose-600 text-white hover:bg-rose-700`} onClick={() => void decide('REJECT')} disabled={busy || !reason.trim()}>Reject</button>
            </>
          }
        >
          <Field title="Reason" needed><textarea value={reason} onChange={(event) => setReason(event.target.value)} className={`${area} w-full`} placeholder="For example: the photo is blurred" autoFocus /></Field>
        </Dialog>
      )}
      {confirmDialog}
    </Section>
  );
}
