'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiRefreshCw } from 'react-icons/fi';
import type { AdminWorkshop, WorkshopStatus } from '@/types/workshops';
import { updateWorkshop } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import { WORKSHOP_STATUS_HINTS, WORKSHOP_STATUS_LABELS, WORKSHOP_STATUSES } from './workshopUtils';

interface WorkshopStatusSwitchProps {
  workshop: AdminWorkshop;
  onUpdated: (workshop: AdminWorkshop) => void;
}

const ACTIVE_TONES: Record<WorkshopStatus, string> = {
  DRAFT: 'bg-surface text-ink',
  OPEN: 'bg-surface text-emerald-700 dark:text-emerald-300',
  CLOSED: 'bg-surface text-amber-700 dark:text-amber-300'
};

export default function WorkshopStatusSwitch({ workshop, onUpdated }: WorkshopStatusSwitchProps) {
  const [pending, setPending] = useState<WorkshopStatus | null>(null);

  const change = async (status: WorkshopStatus) => {
    if (status === workshop.status || pending) return;
    setPending(status);
    try {
      const res = await updateWorkshop(workshop.workshop_id, { status });
      toast.success(`${workshop.title} is now ${WORKSHOP_STATUS_LABELS[status].toLowerCase()}`);
      onUpdated(res.workshop);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to change the status'));
    } finally {
      setPending(null);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={`Status of ${workshop.title}`}
      className="inline-flex items-center p-1 rounded-lg border bg-surface-2 border-line"
    >
      {WORKSHOP_STATUSES.map((status) => {
        const active = workshop.status === status;
        return (
          <button
            key={status}
            type="button"
            role="radio"
            aria-checked={active}
            title={WORKSHOP_STATUS_HINTS[status]}
            disabled={pending !== null}
            onClick={() => void change(status)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:cursor-not-allowed ${
              active ? `${ACTIVE_TONES[status]} shadow-sm` : 'text-ink-2 hover:text-ink'
            }`}
          >
            {pending === status && <FiRefreshCw size={11} className="animate-spin" />}
            {WORKSHOP_STATUS_LABELS[status]}
          </button>
        );
      })}
    </div>
  );
}
