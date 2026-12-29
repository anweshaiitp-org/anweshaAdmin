'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { AdminWorkshop, WorkshopMode, WorkshopUpdatePayload } from '@/types/workshops';
import { createWorkshop, updateWorkshop, uploadWorkshopPoster } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import { PAYMENT_LINK_HINT, PAYMENT_LINK_LABEL, PAYMENT_LINK_PLACEHOLDER } from '@/lib/paymentLinks';
import { festArea, festChip, festInput, festLabel, festMuted } from '../styles';
import Dialog from '@/components/ui/Dialog';
import { primary, secondary } from '@/components/ui/styles';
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
  return <h4 className="border-t border-line pt-4 text-sm font-semibold first:border-0 first:pt-0">{children}</h4>;
}

function FieldError({ message, hint, dark }: { message?: string; hint?: string; dark: boolean }) {
  if (message) return <p className="text-xs font-semibold text-rose-500 mt-1">{message}</p>;
  return hint ? <p className={`text-xs mt-1 ${festMuted(dark)}`}>{hint}</p> : null;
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
      toast.error('Correct the marked fields.');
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

  const submitLabel = phase === 'uploading' ? 'Uploading poster' : phase === 'saving' ? 'Saving' : editing ? 'Save changes' : 'Create workshop';
  const muted = festMuted(dark);

  return (
    <Dialog
      title={editing ? 'Edit workshop' : 'New workshop'}
      onClose={onClose}
      busy={busy}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={secondary}>Cancel</button>
          <button type="submit" form="workshop" disabled={busy} className={primary}>{submitLabel}</button>
        </>
      }
    >
      <form id="workshop" onSubmit={submit} noValidate className="space-y-4">
          <Heading>Details</Heading>
          <div>
            <label htmlFor={`${titleId}-title`} className={`${festLabel} needed`}>Title</label>
            <input aria-required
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
              placeholder="What participants will learn, prerequisites, what to bring"
              className={festArea}
            />
          </div>

          <Heading>Dates and venue</Heading>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${titleId}-start`} className={`${festLabel} needed`}>Start date</label>
              <input aria-required
                id={`${titleId}-start`}
                type="date"
                value={draft.start_date}
                disabled={busy}
                onChange={(event) => changeStart(event.target.value)}
                className={`${festInput(dark, { invalid: Boolean(visibleErrors.start_date) })} `}
              />
              <FieldError message={visibleErrors.start_date} dark={dark} />
            </div>
            <div>
              <label htmlFor={`${titleId}-end`} className={`${festLabel} needed`}>End date</label>
              <input aria-required
                id={`${titleId}-end`}
                type="date"
                value={draft.end_date}
                min={draft.start_date || undefined}
                disabled={busy}
                onChange={(event) => patch({ end_date: event.target.value })}
                className={`${festInput(dark, { invalid: Boolean(visibleErrors.end_date) })} `}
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
                placeholder="2 days, 6 to 10 hours"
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

          <Heading><span className="needed">Modes and fees</span></Heading>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {WORKSHOP_MODES.map((mode) => {
              const checked = draft.modes.includes(mode);
              const field = feeField(mode);
              return (
                <div
                  key={mode}
                  className={`p-3 rounded-lg border space-y-3 transition-colors ${
                    checked ? 'border-accent bg-accent-soft' : 'border-line'
                  }`}
                >
                  <label className={`flex items-start gap-3 ${busy ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={busy}
                      onChange={() => toggleMode(mode)}
                      className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                    />
                    <span>
                      <span className="block text-sm font-semibold">{WORKSHOP_MODE_LABELS[mode]}</span>
                      <span className={`block text-xs ${muted}`}>{MODE_HINTS[mode]}</span>
                    </span>
                  </label>
                  {checked && (
                    <div>
                      <label htmlFor={`${titleId}-${field}`} className={`${festLabel} needed`}>{WORKSHOP_MODE_LABELS[mode]} fee</label>
                      <div className="relative">
                        <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${muted}`}>₹</span>
                        <input aria-required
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
            <label htmlFor={`${titleId}-order`} className={`${festLabel} needed`}>Display order</label>
            <input aria-required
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
      </form>
    </Dialog>
  );
}
