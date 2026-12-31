'use client';

import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiExternalLink, FiEye, FiMail, FiPhone, FiPhoneCall, FiRotateCcw, FiTrash2 } from 'react-icons/fi';
import type { IconType } from 'react-icons';
import { useAccess } from '@/context/AccessContext';
import { publishNewContactCount } from '@/hooks/useNewContactCount';
import { useFestResource } from '@/hooks/useFestResource';
import { usePaged, useRows } from '@/hooks/usePaged';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchContactMessages, markContactMessage } from '@/lib/contactService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import { CONTACT_STATUSES, type ContactMessage, type ContactStatus } from '@/types/contact';
import Badge, { words, type Tone } from '@/components/ui/Badge';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';
import { card, secondary } from '@/components/ui/styles';

type View = ContactStatus | 'ALL';
const VIEWS: View[] = [...CONTACT_STATUSES, 'ALL'];

const TONES: Record<ContactStatus, Tone> = { NEW: 'wait', SEEN: 'neutral', CONTACTED: 'brand', RESOLVED: 'good', DISCARDED: 'neutral' };

const ACTIONS: { status: ContactStatus; label: string; icon: IconType }[] = [
  { status: 'SEEN', label: 'Seen', icon: FiEye },
  { status: 'CONTACTED', label: 'Contacted', icon: FiPhoneCall },
  { status: 'RESOLVED', label: 'Resolved', icon: FiCheck },
  { status: 'DISCARDED', label: 'Discard', icon: FiTrash2 },
  { status: 'NEW', label: 'Mark as new', icon: FiRotateCcw },
];

const matches = (message: ContactMessage, needle: string) =>
  [message.name, message.email, message.phone, message.message].some((value) => value.toLowerCase().includes(needle));

function MessageCard({ message, busy, onMark }: { message: ContactMessage; busy: boolean; onMark?: (status: ContactStatus) => void }) {
  return (
    <li className={`${card} space-y-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-semibold text-ink break-words">{message.name || 'No name'}</h2>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {message.email && <a href={`mailto:${encodeURIComponent(message.email)}`} className="inline-flex items-center gap-1.5 break-all text-accent-ink hover:underline"><FiMail size={14} aria-hidden className="shrink-0" />{message.email}</a>}
            {message.phone && <a href={`tel:${encodeURIComponent(message.phone)}`} className="inline-flex items-center gap-1.5 text-accent-ink hover:underline"><FiPhone size={14} aria-hidden />{message.phone}</a>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-3">{formatIST(message.time, message.time)}</span>
          <Badge tone={TONES[message.status]}>{words(message.status)}</Badge>
        </div>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm text-ink">{message.message}</p>
      <div className="flex flex-wrap items-center gap-2">
        {onMark && ACTIONS.filter(({ status }) => status !== message.status).map(({ status, label, icon: Icon }) => (
          <button key={status} type="button" onClick={() => onMark(status)} disabled={busy} className={secondary}><Icon size={15} aria-hidden /> {label}</button>
        ))}
        {message.by && <span className="text-xs text-ink-3">{words(message.status)} by {message.by}, {formatIST(message.on, message.on)}</span>}
      </div>
    </li>
  );
}

/** Everything that people wrote on the contact page. The spreadsheet keeps it, with the status set here. */
export default function ContactMessages() {
  const { can } = useAccess();
  const canManage = can('fest:manage');
  const { data, error, loading, reload, setData } = useFestResource(fetchContactMessages, true, 'Failed to load contact messages');
  const [savedView, setView] = useUrlState('status', 'new');
  const view = VIEWS.find((item) => item === savedView.toUpperCase()) || 'NEW';
  const [query, setQuery] = useUrlState('q', '');
  const [size, setSize] = useRows();
  const [saving, setSaving] = useState<string[]>([]);

  useEffect(() => {
    if (data) publishNewContactCount(data.messages);
  }, [data]);

  const newestFirst = useMemo(() => [...(data?.messages || [])].sort((a, b) => b.time.localeCompare(a.time)), [data]);
  const needle = query.trim().toLowerCase();
  const visible = newestFirst.filter((message) => (view === 'ALL' || message.status === view) && (!needle || matches(message, needle)));
  const paged = usePaged(visible, size, { key: `${view}|${query}` });
  const count = (item: View) => (item === 'ALL' ? newestFirst.length : newestFirst.filter((message) => message.status === item).length);

  const mark = async (message: ContactMessage, status: ContactStatus) => {
    setSaving((current) => [...current, message.id]);
    try {
      const { message: updated } = await markContactMessage(message.id, status);
      setData((current) => current && { ...current, messages: current.messages.map((item) => (item.id === updated.id ? updated : item)) });
      toast.success(`Marked as ${words(status).toLowerCase()}.`);
    } catch (reason) {
      toast.error(errorMessage(reason, 'Failed to update the message'));
    } finally {
      setSaving((current) => current.filter((id) => id !== message.id));
    }
  };

  const header = (
    <PageHeader
      title="Contact messages"
      description="What people wrote on the contact page of the website."
      onRefresh={reload}
      refreshing={loading}
      actions={data?.sheet_url && <a href={data.sheet_url} target="_blank" rel="noopener noreferrer" className={secondary}><FiExternalLink size={15} aria-hidden /> Spreadsheet</a>}
    />
  );
  if (!data) return <div className="space-y-5">{header}{error ? <ErrorState message={error} onRetry={reload} /> : <TableSkeleton rows={4} />}</div>;

  return (
    <div className="space-y-5">
      {header}
      <Tabs label="Status" value={view} onChange={(next) => setView(next.toLowerCase())} items={VIEWS.map((item) => ({ value: item, label: words(item), count: count(item), alert: item === 'NEW' }))} />
      <div className="flex flex-wrap items-center gap-2">
        <SearchField value={query} onChange={setQuery} placeholder="Name, email, phone or message" className="basis-full sm:max-w-xs sm:flex-1 sm:basis-auto" />
        <RowsSelect value={size} onChange={setSize} />
      </div>
      {error && <p className="text-sm text-rose-600 dark:text-rose-400">Could not refresh the list: {error}</p>}
      {visible.length === 0
        ? <EmptyState title={needle ? 'No messages match your search' : view === 'ALL' ? 'No messages yet' : `No ${words(view).toLowerCase()} messages`} />
        : (
          <ul className="space-y-3">
            {paged.shown.map((message) => <MessageCard key={message.id} message={message} busy={saving.includes(message.id)} onMark={canManage ? (status) => void mark(message, status) : undefined} />)}
          </ul>
        )}
      <Pager {...paged.pager} />
    </div>
  );
}
