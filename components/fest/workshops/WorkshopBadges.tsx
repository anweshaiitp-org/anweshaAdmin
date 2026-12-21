import React from 'react';
import { FiExternalLink, FiImage } from 'react-icons/fi';
import Image from 'next/image';
import type { AdminWorkshop, WorkshopMode, WorkshopRegistrationStatus, WorkshopStatus } from '@/types/workshops';
import { formatINR } from '@/lib/festFormat';
import { StatusPill, type PillTone } from '../StatusPill';
import { REGISTRATION_STATUS_LABELS, WORKSHOP_MODE_LABELS, WORKSHOP_MODES, WORKSHOP_STATUS_HINTS, WORKSHOP_STATUS_LABELS, workshopFee } from './workshopUtils';

const STATUS_TONES: Record<WorkshopStatus, PillTone> = {
  DRAFT: 'gray',
  OPEN: 'emerald',
  CLOSED: 'amber'
};

const MODE_TONES: Record<WorkshopMode, PillTone> = {
  ONLINE: 'sky',
  OFFLINE: 'violet'
};

const REGISTRATION_TONES: Record<WorkshopRegistrationStatus, PillTone> = {
  CONFIRMED: 'emerald',
  CANCELLED: 'rose'
};

export const WorkshopStatusPill = ({ status }: { status: WorkshopStatus }) => (
  <StatusPill tone={STATUS_TONES[status] || 'gray'} label={WORKSHOP_STATUS_LABELS[status] || status} title={WORKSHOP_STATUS_HINTS[status]} />
);

export const WorkshopModePill = ({ mode }: { mode: WorkshopMode }) => (
  <StatusPill tone={MODE_TONES[mode] || 'gray'} label={WORKSHOP_MODE_LABELS[mode] || mode} />
);

export const RegistrationStatusPill = ({ status }: { status: WorkshopRegistrationStatus }) => (
  <StatusPill tone={REGISTRATION_TONES[status] || 'gray'} label={REGISTRATION_STATUS_LABELS[status] || status} />
);

export function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-rose-500/40 bg-rose-500/15 text-rose-500 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75 animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
      </span>
      Live
    </span>
  );
}

export function ModeFees({ workshop, dark }: { workshop: Pick<AdminWorkshop, 'modes' | 'online_fee' | 'offline_fee'>; dark: boolean }) {
  const offered = WORKSHOP_MODES.filter((mode) => workshop.modes.includes(mode));
  if (!offered.length) return <span className="text-xs font-semibold text-rose-500">No modes offered</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {offered.map((mode) => (
        <span
          key={mode}
          className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs ${dark ? 'border-gray-700 bg-gray-900/60' : 'border-gray-200 bg-gray-50'}`}
        >
          <WorkshopModePill mode={mode} />
          <span className="font-bold tabular-nums">{formatINR(workshopFee(workshop, mode))}</span>
        </span>
      ))}
    </div>
  );
}

export function PaymentLinkTag({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={`Payers are sent to ${url}`}
      className="inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-500 text-xs font-semibold hover:bg-sky-500/20 transition-colors"
    >
      <FiExternalLink size={12} className="shrink-0" />
      <span className="shrink-0">Razorpay link</span>
      <span className="font-mono font-normal truncate">{url.replace(/^https:\/\//, '')}</span>
    </a>
  );
}

export function WorkshopPoster({ url, title, dark, className = '' }: { url: string | null; title: string; dark: boolean; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border shrink-0 ${dark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-100'} ${className}`}
    >
      {url ? (
        <Image src={url} alt={`${title} poster`} fill unoptimized sizes="160px" className="object-cover" />
      ) : (
        <div className={`absolute inset-0 flex flex-col items-center justify-center gap-1.5 ${dark ? 'text-gray-600' : 'text-gray-400'}`}>
          <FiImage size={24} />
          <span className="text-[10px] font-semibold uppercase tracking-wider">No poster</span>
        </div>
      )}
    </div>
  );
}
