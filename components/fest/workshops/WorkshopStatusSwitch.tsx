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
  dark: boolean;
  onUpdated: (workshop: AdminWorkshop) => void;
}

const ACTIVE_TONES: Record<WorkshopStatus, string> = {
  DRAFT: 'bg-gray-600 text-white',
  OPEN: 'bg-emerald-600 text-white',
  CLOSED: 'bg-amber-500 text-white'
};

export default function WorkshopStatusSwitch({ workshop, dark, onUpdated }: WorkshopStatusSwitchProps) {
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
      className={`inline-flex items-center p-1 rounded-xl border ${dark ? 'bg-gray-900 border-gray-700' : 'bg-gray-100 border-gray-200'}`}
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
              active ? `${ACTIVE_TONES[status]} shadow` : dark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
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
