'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiCheck, FiCopy, FiExternalLink, FiMail } from 'react-icons/fi';
import type { TeamRequest } from '@/types/fest';
import { getPublicFormUrl } from '@/components/forms/formLink';
import { festGhostButton, festInput, festMuted, festPrimaryButton } from '../styles';
import { leaderInviteMailto } from './teamRequestUtils';

interface FormHandoffPanelProps {
  request: TeamRequest;
  formId: string;
  dark: boolean;
}

export default function FormHandoffPanel({ request, formId, dark }: FormHandoffPanelProps) {
  const [copied, setCopied] = useState(false);
  const url = getPublicFormUrl(formId);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Form link copied');
    } catch {
      toast.error('Could not copy the link. Select it and copy it manually.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={url}
          aria-label="Public form link"
          onFocus={(event) => event.target.select()}
          className={`${festInput(dark)} font-mono text-xs`}
        />
        <button type="button" onClick={() => void copy()} className={`${festGhostButton(dark)} shrink-0`}>
          {copied ? <FiCheck size={14} className="text-emerald-500" /> : <FiCopy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a href={leaderInviteMailto(request, url)} className={festPrimaryButton}>
          <FiMail size={15} /> Email link to {request.leader_name}
        </a>
        <Link href={`/admin/forms/${encodeURIComponent(formId)}`} className={festGhostButton(dark)}>
          <FiExternalLink size={14} /> Open form details
        </Link>
      </div>
      <p className={`text-xs leading-relaxed ${festMuted(dark)}`}>
        The email opens in your mail app, addressed to {request.leader_email}, with the link and the steps:{' '}
        {request.request_type === 'CONTINGENT'
          ? 'open the link, fill in the leader details, check the inbox for login details, set a new password, then add members.'
          : 'share the link with every member, and each of them fills in the form alone.'}
      </p>
    </div>
  );
}
