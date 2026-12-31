'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiExternalLink, FiLink, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAccess } from '@/context/AccessContext';
import { useFestResource } from '@/hooks/useFestResource';
import { errorMessage } from '@/lib/festFormat';
import { deleteQuickLink, fetchQuickLinks, saveQuickLink, type QuickLink } from '@/lib/quickLinkService';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, control, primary, secondary } from '@/components/ui/styles';
import { useConfirm } from '@/components/ui/useConfirm';

/** People type "drive.google.com/…"; the server wants the full address. */
const fullAddress = (value: string) => {
  const text = value.trim();
  return !text || /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
};

const hostOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
};

function LinkDialog({ link, onClose, onSaved }: { link?: QuickLink; onClose: () => void; onSaved: (link: QuickLink) => void }) {
  const [title, setTitle] = useState(link?.title || '');
  const [url, setUrl] = useState(link?.url || '');
  const [note, setNote] = useState(link?.note || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      onSaved(await saveQuickLink({ title, url: fullAddress(url), note }, link?.link_id));
      toast.success(link ? 'Link saved.' : 'Link added.');
      onClose();
    } catch (reason) {
      setError(errorMessage(reason, 'Failed to save the link'));
      setSaving(false);
    }
  };

  return (
    <Dialog
      title={link ? 'Edit link' : 'New link'}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="quick-link" className={primary} disabled={saving || !title.trim() || !url.trim()}>{saving ? 'Saving…' : 'Save'}</button>
        </>
      }
    >
      <form id="quick-link" onSubmit={save} className="space-y-4">
        <Field title="Name" needed><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} className={`${control} w-full`} /></Field>
        <Field title="Web address" needed><input value={url} onChange={(event) => setUrl(event.target.value)} inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={2000} placeholder="https://" className={`${control} w-full`} /></Field>
        <Field title="Note" hint="Optional. What it is for."><input value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} className={`${control} w-full`} /></Field>
        {error && <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
      </form>
    </Dialog>
  );
}

export default function QuickLinksPage() {
  const { isSuperAdmin } = useAccess();
  const { data: links, error, loading, reload, setData } = useFestResource(fetchQuickLinks, true, 'Failed to load the links');
  const [editing, setEditing] = useState<QuickLink | 'new' | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const onSaved = (saved: QuickLink) =>
    setData((current) => (current?.some((link) => link.link_id === saved.link_id) ? current.map((link) => (link.link_id === saved.link_id ? saved : link)) : [...(current || []), saved]));

  const remove = async (link: QuickLink) => {
    if (!(await confirm({ title: 'Delete this link?', body: `"${link.title}" is removed for everyone.`, action: 'Delete' }))) return;
    try {
      await deleteQuickLink(link.link_id);
      setData((current) => (current || []).filter((item) => item.link_id !== link.link_id));
      toast.success('Link deleted.');
    } catch (reason) {
      toast.error(errorMessage(reason, 'Failed to delete the link'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quick links"
        description="Useful addresses for the team."
        onRefresh={reload}
        refreshing={loading}
        actions={isSuperAdmin && links && <IconButton icon={FiPlus} label="New link" tone="primary" showLabel onClick={() => setEditing('new')} />}
      />
      {!links && (error ? <ErrorState message={error} onRetry={reload} /> : <TableSkeleton rows={4} />)}
      {links && error && <p className="text-sm text-rose-600 dark:text-rose-400">Could not refresh the list: {error}</p>}
      {links?.length === 0 && <EmptyState icon={FiLink} title="No links yet">{isSuperAdmin ? 'Add the first one with New link.' : 'A Super Admin can add them.'}</EmptyState>}
      {links && links.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {links.map((link) => (
            <li key={link.link_id} className={`${card} flex items-start gap-2 p-4 transition-colors hover:border-line-strong`}>
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="group min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-semibold text-ink group-hover:text-accent-ink"><span className="min-w-0 break-words">{link.title}</span><FiExternalLink size={14} aria-hidden className="shrink-0 text-ink-3" /></span>
                <span className="mt-0.5 block truncate text-xs text-ink-3">{hostOf(link.url)}</span>
                {link.note && <span className="mt-2 block break-words text-sm text-ink-2">{link.note}</span>}
              </a>
              {isSuperAdmin && (
                <span className="-mr-2 -mt-1.5 flex shrink-0">
                  <IconButton icon={FiEdit2} label={`Edit ${link.title}`} tone="plain" onClick={() => setEditing(link)} />
                  <IconButton icon={FiTrash2} label={`Delete ${link.title}`} tone="danger" onClick={() => void remove(link)} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && <LinkDialog link={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={onSaved} />}
      {confirmDialog}
    </div>
  );
}
