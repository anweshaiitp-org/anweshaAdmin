'use client';

import React, { useId, useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import toast from 'react-hot-toast';
import { FiExternalLink, FiLink, FiPower, FiRefreshCw, FiSave, FiVideo } from 'react-icons/fi';
import type { AdminWorkshop } from '@/types/workshops';
import { FestApiError, updateWorkshop } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import ConfirmDialog from '../ConfirmDialog';
import { StatusPill } from '../StatusPill';
import { festGhostButton, festInner, festInput, festMuted } from '../styles';
import { LiveBadge } from './WorkshopBadges';
import { isHttpsUrl } from './workshopUtils';

interface WorkshopMeetingPanelProps {
  workshop: AdminWorkshop;
  dark: boolean;
  onUpdated: (workshop: AdminWorkshop) => void;
}

type Busy = 'link' | 'live' | null;

const liveErrorMessage = (error: unknown, activating: boolean) => {
  if (error instanceof FestApiError && error.code === 'MEETING_LINK_REQUIRED') return 'Save a meeting link before activating it';
  return errorMessage(error, activating ? 'Failed to activate the meeting link' : 'Failed to deactivate the meeting link');
};

export default function WorkshopMeetingPanel({ workshop, dark, onUpdated }: WorkshopMeetingPanelProps) {
  const inputId = useId();
  const saved = workshop.meeting_link || '';
  const [link, setLink] = useState(saved);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [confirming, setConfirming] = useState(false);

  const trimmed = link.trim();
  const dirty = trimmed !== saved;
  useUnsaved(dirty && busy === null);
  const invalid = trimmed !== '' && !isHttpsUrl(trimmed);
  const live = workshop.meeting_live;
  const onlineCount = workshop.stats.online;
  const muted = festMuted(dark);

  const saveLink = async () => {
    setTouched(true);
    if (invalid) {
      toast.error('Enter a full link starting with https://');
      return;
    }
    if (!trimmed && live) {
      toast.error('Deactivate the link before removing it');
      return;
    }
    setBusy('link');
    try {
      const res = await updateWorkshop(workshop.workshop_id, { meeting_link: trimmed || null });
      toast.success(trimmed ? 'Meeting link saved' : 'Meeting link removed');
      onUpdated(res.workshop);
      setTouched(false);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save the meeting link'));
    } finally {
      setBusy(null);
    }
  };

  const setLive = async () => {
    const activating = !live;
    setBusy('live');
    try {
      const res = await updateWorkshop(workshop.workshop_id, { meeting_live: activating });
      toast.success(activating ? 'Meeting link is live' : 'Meeting link deactivated');
      onUpdated(res.workshop);
      setConfirming(false);
    } catch (error) {
      toast.error(liveErrorMessage(error, activating));
    } finally {
      setBusy(null);
    }
  };

  const activateBlocked = !live && (!saved || dirty);
  const activateHint = !saved
    ? 'Save a meeting link to activate it.'
    : dirty
    ? 'Save or discard your link changes before activating.'
    : live
    ? `Online registrants (${onlineCount}) see this workshop as Live and can join now.`
    : `Activating shows a Join button to all ${onlineCount} online registrant${onlineCount === 1 ? '' : 's'}.`;

  return (
    <section className={`p-4 space-y-3 ${festInner(dark)}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-xs font-semibold text-accent-ink">
          <FiVideo size={14} /> Online meeting
        </h4>
        {live ? <LiveBadge /> : <StatusPill tone="gray" label="Not live" />}
      </div>

      <div className="flex flex-col md:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <FiLink className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" size={15} />
          <label htmlFor={inputId} className="sr-only">Meeting link</label>
          <input
            id={inputId}
            type="url"
            inputMode="url"
            value={link}
            disabled={busy !== null}
            placeholder="https://meet.google.com/abc-defg-hij"
            onBlur={() => setTouched(true)}
            onChange={(event) => setLink(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                if (dirty) void saveLink();
              }
            }}
            className={festInput(dark, { invalid: touched && invalid, icon: true })}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => void saveLink()} disabled={!dirty || busy !== null} className={festGhostButton(dark)}>
            {busy === 'link' ? <FiRefreshCw size={13} className="animate-spin" /> : <FiSave size={13} />} Save
          </button>
          {dirty && (
            <button
              type="button"
              onClick={() => {
                setLink(saved);
                setTouched(false);
              }}
              disabled={busy !== null}
              className={festGhostButton(dark)}
            >
              Discard
            </button>
          )}
          {saved && (
            <a href={saved} target="_blank" rel="noopener noreferrer" title="Open the saved link" className={festGhostButton(dark)}>
              <FiExternalLink size={13} /> Open
            </a>
          )}
        </div>
      </div>
      {touched && invalid && <p className="text-xs font-semibold text-rose-500">Enter a full link starting with https://</p>}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className={`text-xs ${muted}`}>{activateHint}</p>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={activateBlocked || busy !== null}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${
            live ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          {busy === 'live' ? <FiRefreshCw size={13} className="animate-spin" /> : <FiPower size={13} />}
          {live ? 'Deactivate' : 'Activate link'}
        </button>
      </div>

      <ConfirmDialog
        open={confirming}
        dark={dark}
        title={live ? 'Deactivate the meeting link?' : 'Activate the meeting link?'}
        tone={live ? 'danger' : 'primary'}
        confirmLabel={live ? 'Deactivate' : 'Activate'}
        busy={busy === 'live'}
        onConfirm={() => void setLive()}
        onCancel={() => setConfirming(false)}
        message={
          live ? (
            <>Online registrants will stop seeing <strong>{workshop.title}</strong> as Live and their Join button will be disabled.</>
          ) : (
            <>
              All {onlineCount} online registrant{onlineCount === 1 ? '' : 's'} of <strong>{workshop.title}</strong> will see it as Live on their
              profile, and their Join button will open:
              <span className="block mt-2 font-mono text-xs break-all">{saved}</span>
            </>
          )
        }
      />
    </section>
  );
}
