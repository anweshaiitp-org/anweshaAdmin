'use client';

import React from 'react';
import type { TeamRequest } from '@/types/fest';
import { FORM_TYPE_LABELS } from '@/lib/festConstants';
import Dialog from '@/components/ui/Dialog';
import { primary, secondary } from '@/components/ui/styles';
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
  return (
    <Dialog
      title="Form created"
      description={`${FORM_TYPE_LABELS[request.request_type]} form for ${request.college_name}`}
      onClose={onClose}
      busy={linking}
      footer={<button type="button" onClick={onClose} disabled={linking} className={primary}>Done</button>}
    >
      <div className="space-y-4">
        {linking ? (
          <p className="text-sm text-ink-2">Connecting the form to request {request.request_id}</p>
        ) : !linked && (
          <div className="space-y-2 text-sm text-amber-700 dark:text-amber-300">
            <p>The form was made, but request {request.request_id} is not connected to it yet.</p>
            <button type="button" onClick={onRetryLink} className={secondary}>Try again</button>
          </div>
        )}
        <h3 className="text-sm font-semibold">{request.request_type === 'CONTINGENT' ? 'Send the link to the leader' : 'Send the link to the group'}</h3>
        <FormHandoffPanel request={request} formId={formId} dark={dark} />
      </div>
    </Dialog>
  );
}
