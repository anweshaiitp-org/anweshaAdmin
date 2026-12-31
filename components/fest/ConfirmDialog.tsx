'use client';

import React from 'react';
import Dialog from '@/components/ui/Dialog';
import { primary, secondary } from '@/components/ui/styles';
import { festDangerButton } from './styles';

interface ConfirmDialogProps {
  open: boolean;
  dark?: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export default function ConfirmDialog({ open, title, message, confirmLabel, tone = 'primary', busy = false, confirmDisabled = false, onConfirm, onCancel, children }: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <Dialog
      compact
      title={title}
      onClose={onCancel}
      busy={busy}
      footer={
        <>
          <button type="button" className={secondary} onClick={onCancel} disabled={busy}>Go back</button>
          <button type="button" className={tone === 'danger' ? festDangerButton : primary} onClick={onConfirm} disabled={busy || confirmDisabled}>{busy ? 'Working' : confirmLabel}</button>
        </>
      }
    >
      <div className="text-sm text-ink-2">{message}</div>
      {children && <div className="mt-4">{children}</div>}
    </Dialog>
  );
}
