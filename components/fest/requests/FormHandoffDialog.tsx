'use client';

import React, { useEffect, useId } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiRefreshCw } from 'react-icons/fi';
import type { TeamRequest } from '@/types/fest';
import { FORM_TYPE_LABELS } from '@/lib/festConstants';
import { festGhostButton, festMuted } from '../styles';
import FormHandoffPanel from './FormHandoffPanel';

interface FormHandoffDialogProps {
  dark: boolean;
  request: TeamRequest;
  formId: string;
  linked: boolean;
  linking: boolean;
  onRetryLink: () => void;
  onClose: () => void;
}

export default function FormHandoffDialog({ dark, request, formId, linked, linking, onRetryLink, onClose }: FormHandoffDialogProps) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !linking) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [linking, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto" onClick={() => !linking && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full max-w-lg my-8 rounded-2xl border shadow-2xl p-6 space-y-5 ${
          dark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl shrink-0 bg-emerald-500/10 text-emerald-500">
            <FiCheckCircle size={20} />
          </div>
          <div className="min-w-0">
            <h3 id={titleId} className="text-lg font-bold">Registration form created</h3>
            <p className={`text-sm mt-0.5 ${festMuted(dark)}`}>
              {FORM_TYPE_LABELS[request.request_type]} form for {request.college_name} · <span className="font-mono text-xs">{formId}</span>
            </p>
          </div>
        </div>

        {linking ? (
          <p className={`flex items-center gap-2 text-xs ${festMuted(dark)}`}>
            <FiRefreshCw size={13} className="animate-spin" /> Linking the form to request {request.request_id}…
          </p>
        ) : linked ? (
          <p className="text-xs font-semibold text-emerald-500">Request {request.request_id} is now marked as form created.</p>
        ) : (
          <div className={`p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs space-y-2 ${dark ? 'text-amber-400' : 'text-amber-600'}`}>
            <p className="flex items-start gap-2">
              <FiAlertTriangle size={14} className="shrink-0 mt-0.5" />
              The form exists, but request {request.request_id} could not be linked to it yet.
            </p>
            <button type="button" onClick={onRetryLink} className={festGhostButton(dark)}>
              <FiRefreshCw size={13} /> Link form to request
            </button>
          </div>
        )}

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-violet-500">Send the link to the leader</h4>
          <FormHandoffPanel request={request} formId={formId} dark={dark} />
        </div>

        <div className={`flex justify-end pt-4 border-t ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
          <button
            type="button"
            onClick={onClose}
            disabled={linking}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 ${
              dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
