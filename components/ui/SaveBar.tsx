import React from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { primary, secondary } from './styles';

interface Props { shown: boolean; busy: boolean; onDiscard: () => void; /** What was changed is still there after opening another page. */ kept?: boolean; /** Leave out inside a form: the button then submits it. */ onSave?: () => void; note?: string }

/** Comes up at the bottom as soon as something was changed. */
export default function SaveBar({ shown, busy, onDiscard, onSave, kept, note = 'Not saved yet' }: Props) {
  useUnsaved(shown && !busy, { kept });
  if (!shown) return null;
  return (
    <div className="motion-page sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-line-strong bg-surface/90 p-3 pl-4 shadow-xl backdrop-blur-md">
      <span className="text-sm text-ink-2">{note}</span>
      <span className="flex shrink-0 gap-2">
        <button type="button" disabled={busy} onClick={onDiscard} className={secondary}>Discard</button>
        <button type={onSave ? 'button' : 'submit'} disabled={busy} onClick={onSave} className={primary}>{busy ? 'Saving' : 'Save'}</button>
      </span>
    </div>
  );
}
