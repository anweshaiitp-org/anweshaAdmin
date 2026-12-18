'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit3, FiPlus, FiRefreshCw, FiX } from 'react-icons/fi';
import type { AdminWorkshop, WorkshopMode, WorkshopUpdatePayload } from '@/types/workshops';
import { createWorkshop, updateWorkshop, uploadWorkshopPoster } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import { PAYMENT_LINK_HINT, PAYMENT_LINK_LABEL, PAYMENT_LINK_PLACEHOLDER } from '@/lib/paymentLinks';
import { festChip, festInput, festLabel, festMuted, festPrimaryButton } from '../styles';
import WorkshopPosterField, { type PosterValue } from './WorkshopPosterField';
import {
  draftFromWorkshop,
  emptyWorkshopDraft,
  feeField,
  toCreatePayload,
  toUpdatePayload,
  validateWorkshopDraft,
  type WorkshopDraft
} from './workshopDraft';
import { WORKSHOP_MODE_LABELS, WORKSHOP_MODES, WORKSHOP_STATUS_HINTS, WORKSHOP_STATUS_LABELS, WORKSHOP_STATUSES, addDaysToDate } from './workshopUtils';

interface WorkshopEditorModalProps {
  dark: boolean;
  workshop: AdminWorkshop | null;
  defaultSortOrder: number;
  onClose: () => void;
  onSaved: (workshop: AdminWorkshop) => void;
}

type Phase = 'idle' | 'uploading' | 'saving';

const MODE_HINTS: Record<WorkshopMode, string> = {
  ONLINE: 'Live sessions over a meeting link',
  OFFLINE: 'In person at the venue'
};

function Heading({ children }: { children: React.ReactNode }) {
  return <h4 className="text-xs font-bold uppercase tracking-wider text-violet-500 pt-2">{children}</h4>;
}

function FieldError({ message, hint, dark }: { message?: string; hint?: string; dark: boolean }) {
  if (message) return <p className="text-xs font-semibold text-rose-500 mt-1">{message}</p>;
  return hint ? <p className={`text-[11px] mt-1 ${festMuted(dark)}`}>{hint}</p> : null;
}

const initialPoster = (workshop: AdminWorkshop | null): PosterValue =>
  workshop?.poster_key ? { kind: 'saved', key: workshop.poster_key, url: workshop.poster_url } : { kind: 'none' };

export default function WorkshopEditorModal({ dark, workshop, defaultSortOrder, onClose, onSaved }: WorkshopEditorModalProps) {
  const titleId = useId();
  const editing = workshop !== null;
  const [draft, setDraft] = useState<WorkshopDraft>(() => (workshop ? draftFromWorkshop(workshop) : emptyWorkshopDraft(defaultSortOrder)));
  const [poster, setPoster] = useState<PosterValue>(() => initialPoster(workshop));
  const [phase, setPhase] = useState<Phase>('idle');
  const [showErrors, setShowErrors] = useState(false);
  const uploadedRef = useRef<{ file: File; key: string } | null>(null);

  const busy = phase !== 'idle';
  const errors = useMemo(() => validateWorkshopDraft(draft), [draft]);
  const visibleErrors = showErrors ? errors : {};

  useEffect(() => {
    if (poster.kind !== 'file') return;
    const url = poster.preview;
    return () => URL.revokeObjectURL(url);
  }, [poster]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const patch = (update: Partial<WorkshopDraft>) => setDraft((current) => ({ ...current, ...update }));

  const changeStart = (value: string) =>
    setDraft((current) => ({
      ...current,
      start_date: value,
      end_date: value && (!current.end_date || current.end_date < value) ? addDaysToDate(value, 1) || value : current.end_date
    }));

  const toggleMode = (mode: WorkshopMode) =>
    setDraft((current) => ({
      ...current,
      modes: current.modes.includes(mode)
        ? current.modes.filter((entry) => entry !== mode)
        : WORKSHOP_MODES.filter((entry) => entry === mode || current.modes.includes(entry))
    }));

  const uploadPoster = async () => {
    if (poster.kind !== 'file') return null;
    if (uploadedRef.current?.file === poster.file) return uploadedRef.current.key;
    const key = await uploadWorkshopPoster(poster.file, poster.contentType);
    uploadedRef.current = { file: poster.file, key };
    return key;
  };

  const save = async () => {
    const posterKey = await uploadPoster();
    setPhase('saving');
    if (!workshop) {
      const { workshop: created } = await createWorkshop({ ...toCreatePayload(draft), ...(posterKey ? { poster_key: posterKey } : {}) });
      toast.success('Workshop created');
      onSaved(created);
      return;
    }
    const payload: WorkshopUpdatePayload = toUpdatePayload(draft, workshop);
    if (posterKey) payload.poster_key = posterKey;
    else if (poster.kind === 'none' && workshop.poster_key) payload.poster_key = null;
    if (!Object.keys(payload).length) {
      toast('No changes to save');
      onClose();
      return;
    }
    const { workshop: updated } = await updateWorkshop(workshop.workshop_id, payload);
    toast.success('Workshop saved');
    onSaved(updated);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setShowErrors(true);
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted fields');
      return;
    }
    setPhase(poster.kind === 'file' && uploadedRef.current?.file !== poster.file ? 'uploading' : 'saving');
    try {
      await save();
    } catch (error) {
      toast.error(errorMessage(error, editing ? 'Failed to save the workshop' : 'Failed to create the workshop'));
      setPhase('idle');
    }
  };

  const submitLabel = phase === 'uploading' ? 'Uploading poster…' : phase === 'saving' ? 'Saving…' : editing ? 'Save changes' : 'Create workshop';
  const muted = festMuted(dark);

  return (
    <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full max-w-2xl my-8 rounded-2xl border shadow-2xl ${dark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
      >
        <div className={`flex items-center justify-between gap-3 px-6 py-4 border-b ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="min-w-0">
            <h3 id={titleId} className="text-lg font-bold flex items-center gap-2">
              {editing ? <FiEdit3 className="text-violet-500" /> : <FiPlus className="text-violet-500" />}
              {editing ? 'Edit workshop' : 'New workshop'}
            </h3>
            {workshop && <p className={`text-xs mt-0.5 truncate font-mono ${muted}`}>{workshop.workshop_id}</p>}
          </div>
          <button type="button" onClick={onClose} disabled={busy} title="Close" className={`p-1 rounded-full cursor-pointer disabled:opacity-50 ${muted}`}>
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={submit} noValidate className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <Heading>Details</Heading>
          <div>
            <label htmlFor={`${titleId}-title`} className={festLabel}>Title *</label>
            <input
              id={`${titleId}-title`}
              value={draft.title}
              disabled={busy}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="e.g. Drone Building Workshop"
              className={festInput(dark, { invalid: Boolean(visibleErrors.title) })}
            />
            <FieldError message={visibleErrors.title} dark={dark} />
          </div>
          <div>
            <label htmlFor={`${titleId}-summary`} className={festLabel}>Summary</label>
            <input
              id={`${titleId}-summary`}
              value={draft.summary}
              disabled={busy}
              onChange={(event) => patch({ summary: event.target.value })}
              placeholder="One line shown on the workshop card"
              className={festInput(dark)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-description`} className={festLabel}>Description</label>
            <textarea
              id={`${titleId}-description`}
              rows={4}
              value={draft.description}
              disabled={busy}
              onChange={(event) => patch({ description: event.target.value })}
              placeholder="What participants will learn, prerequisites, what to bring…"
              className={festInput(dark)}
            />
          </div>

          <Heading>Schedule & venue</Heading>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${titleId}-start`} className={festLabel}>Start date *</label>
              <input
                id={`${titleId}-start`}
                type="date"
                value={draft.start_date}
                disabled={busy}
                onChange={(event) => changeStart(event.target.value)}
                className={`${festInput(dark, { invalid: Boolean(visibleErrors.start_date) })} ${dark ? '[color-scheme:dark]' : ''}`}
              />
              <FieldError message={visibleErrors.start_date} dark={dark} />
            </div>
            <div>
              <label htmlFor={`${titleId}-end`} className={festLabel}>End date *</label>
              <input
                id={`${titleId}-end`}
                type="date"
                value={draft.end_date}
                min={draft.start_date || undefined}
                disabled={busy}
                onChange={(event) => patch({ end_date: event.target.value })}
                className={`${festInput(dark, { invalid: Boolean(visibleErrors.end_date) })} ${dark ? '[color-scheme:dark]' : ''}`}
              />
              <FieldError message={visibleErrors.end_date} dark={dark} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${titleId}-duration`} className={festLabel}>Duration label</label>
              <input
                id={`${titleId}-duration`}
                value={draft.duration_label}
                disabled={busy}
                onChange={(event) => patch({ duration_label: event.target.value })}
                placeholder="2 Days | 6-10 hours"
                className={festInput(dark)}
              />
            </div>
            <div>
              <label htmlFor={`${titleId}-venue`} className={festLabel}>Venue</label>
              <input
                id={`${titleId}-venue`}
                value={draft.venue}
                disabled={busy}
                onChange={(event) => patch({ venue: event.target.value })}
                placeholder="e.g. Tutorial Block, IIT Patna"
                className={festInput(dark)}
              />
              <FieldError dark={dark} hint="Where the offline sessions take place" />
            </div>
          </div>

          <Heading>Modes & fees</Heading>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {WORKSHOP_MODES.map((mode) => {
              const checked = draft.modes.includes(mode);
              const field = feeField(mode);
              return (
                <div
                  key={mode}
                  className={`p-3 rounded-xl border space-y-3 transition-colors ${
                    checked ? 'border-violet-500/60 bg-violet-500/5' : dark ? 'border-gray-700' : 'border-gray-200'
                  }`}
                >
                  <label className={`flex items-start gap-3 ${busy ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={busy}
                      onChange={() => toggleMode(mode)}
                      className="mt-0.5 h-4 w-4 accent-violet-600 cursor-pointer"
                    />
                    <span>
                      <span className="block text-sm font-bold">{WORKSHOP_MODE_LABELS[mode]}</span>
                      <span className={`block text-[11px] ${muted}`}>{MODE_HINTS[mode]}</span>
                    </span>
                  </label>
                  {checked && (
                    <div>
                      <label htmlFor={`${titleId}-${field}`} className={festLabel}>{WORKSHOP_MODE_LABELS[mode]} fee *</label>
                      <div className="relative">
                        <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${muted}`}>₹</span>
                        <input
                          id={`${titleId}-${field}`}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={draft[field]}
                          disabled={busy}
                          onChange={(event) => patch(field === 'online_fee' ? { online_fee: event.target.value } : { offline_fee: event.target.value })}
                          className={festInput(dark, { invalid: Boolean(visibleErrors[field]), icon: true })}
                        />
                      </div>
                      <FieldError message={visibleErrors[field]} dark={dark} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {visibleErrors.modes && <p className="text-xs font-semibold text-rose-500">{visibleErrors.modes}</p>}

          <Heading>Visibility</Heading>
          <div>
            <span className={festLabel}>Status</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Status">
              {WORKSHOP_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  role="radio"
                  aria-checked={draft.status === status}
                  disabled={busy}
                  onClick={() => patch({ status })}
                  className={festChip(draft.status === status, dark)}
                >
                  {WORKSHOP_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
            <FieldError dark={dark} hint={WORKSHOP_STATUS_HINTS[draft.status]} />
          </div>
          <div className="sm:w-1/2">
            <label htmlFor={`${titleId}-order`} className={festLabel}>Display order</label>
            <input
              id={`${titleId}-order`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={draft.sort_order}
              disabled={busy}
              onChange={(event) => patch({ sort_order: event.target.value })}
              className={festInput(dark, { invalid: Boolean(visibleErrors.sort_order) })}
            />
            <FieldError message={visibleErrors.sort_order} dark={dark} hint="Lower numbers are listed first" />
          </div>

          <Heading>Payment</Heading>
          <div>
            <label htmlFor={`${titleId}-payment-link`} className={festLabel}>{PAYMENT_LINK_LABEL}</label>
            <input
              id={`${titleId}-payment-link`}
              type="url"
              inputMode="url"
              value={draft.payment_link}
              disabled={busy}
              onChange={(event) => patch({ payment_link: event.target.value })}
              placeholder={PAYMENT_LINK_PLACEHOLDER}
              className={`${festInput(dark, { invalid: Boolean(visibleErrors.payment_link) })} font-mono text-xs`}
            />
            <FieldError message={visibleErrors.payment_link} dark={dark} hint={PAYMENT_LINK_HINT} />
          </div>

          <Heading>Poster</Heading>
          <WorkshopPosterField value={poster} dark={dark} disabled={busy} onChange={setPoster} />

          <div className={`flex justify-end gap-3 pt-4 border-t ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 ${
                dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className={festPrimaryButton}>
              {busy && <FiRefreshCw className="animate-spin" size={14} />}
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
