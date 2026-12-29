'use client';

import React, { useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import toast from 'react-hot-toast';
import { FiRefreshCw, FiSave } from 'react-icons/fi';
import type { TeamRequest } from '@/types/fest';
import { updateTeamRequest } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import { festGhostButton, festInner, festInput, festMuted, festPrimaryButton } from '../styles';

const NOTE_LIMIT = 1000;

interface AdminNoteEditorProps {
  request: TeamRequest;
  dark: boolean;
  canManage: boolean;
  onUpdated: (request: TeamRequest) => void;
}

export default function AdminNoteEditor({ request, dark, canManage, onUpdated }: AdminNoteEditorProps) {
  const saved = request.admin_note || '';
  const [note, setNote] = useState(saved);
  const [saving, setSaving] = useState(false);
  const dirty = note.trim() !== saved.trim();
  useUnsaved(dirty && !saving);

  if (!canManage) {
    return saved ? (
      <p className={`p-4 text-sm whitespace-pre-wrap break-words ${festInner(dark)}`}>{saved}</p>
    ) : (
      <p className={`text-sm ${festMuted(dark)}`}>No note yet.</p>
    );
  }

  const save = async () => {
    const value = note.trim();
    setSaving(true);
    try {
      const res = await updateTeamRequest(request.request_id, { admin_note: value || null });
      onUpdated(res.request);
      setNote(res.request.admin_note || '');
      toast.success(value ? 'Note saved' : 'Note cleared');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save the note'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <textarea
        rows={4}
        maxLength={NOTE_LIMIT}
        value={note}
        disabled={saving}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Calls made, follow-ups, decisions. Visible to admins only."
        aria-label="Admin note"
        className={festInput(dark)}
      />
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs tabular-nums ${festMuted(dark)}`}>
          {note.length}/{NOTE_LIMIT}
          {dirty && <span className="ml-2 font-semibold text-amber-500">Unsaved changes</span>}
        </span>
        <div className="flex items-center gap-2">
          {dirty && (
            <button type="button" onClick={() => setNote(saved)} disabled={saving} className={festGhostButton(dark)}>
              Discard
            </button>
          )}
          <button type="button" onClick={() => void save()} disabled={!dirty || saving} className={festPrimaryButton}>
            {saving ? <FiRefreshCw size={14} className="animate-spin" /> : <FiSave size={14} />}
            Save note
          </button>
        </div>
      </div>
    </div>
  );
}
