'use client';

import React from 'react';
import Link from 'next/link';
import { FiCalendar, FiClock, FiEdit3, FiMapPin, FiUsers } from 'react-icons/fi';
import type { AdminWorkshop } from '@/types/workshops';
import { formatINR, formatIST } from '@/lib/festFormat';
import { festCard, festGhostButton, festInner, festMuted } from '../styles';
import { LiveBadge, ModeFees, PaymentLinkTag, WorkshopPoster, WorkshopStatusPill } from './WorkshopBadges';
import WorkshopMeetingPanel from './WorkshopMeetingPanel';
import WorkshopStatusSwitch from './WorkshopStatusSwitch';
import { formatWorkshopDates } from './workshopUtils';

interface WorkshopCardProps {
  workshop: AdminWorkshop;
  dark: boolean;
  onEdit: (workshop: AdminWorkshop) => void;
  onUpdated: (workshop: AdminWorkshop) => void;
}

export function WorkshopStatsRow({ workshop, dark }: { workshop: AdminWorkshop; dark: boolean }) {
  const offersOnline = workshop.modes.includes('ONLINE');
  const offersOffline = workshop.modes.includes('OFFLINE');
  const items = [
    { label: 'Online', value: workshop.stats.online, dimmed: !offersOnline && !workshop.stats.online },
    { label: 'Offline', value: workshop.stats.offline, dimmed: !offersOffline && !workshop.stats.offline },
    { label: 'Total', value: workshop.stats.total, dimmed: false },
    { label: 'Revenue', value: formatINR(workshop.stats.revenue), dimmed: false }
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {items.map((item) => (
        <div key={item.label} className={`px-3 py-2 ${festInner(dark)} ${item.dimmed ? 'opacity-50' : ''}`}>
          <p className={`text-[10px] font-semibold uppercase tracking-wider ${festMuted(dark)}`}>{item.label}</p>
          <p className="text-base font-extrabold tabular-nums truncate">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export function WorkshopMeta({ workshop, dark }: { workshop: AdminWorkshop; dark: boolean }) {
  const muted = festMuted(dark);
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${muted}`}>
      <span className="inline-flex items-center gap-1.5">
        <FiCalendar size={13} /> {formatWorkshopDates(workshop.start_date, workshop.end_date)}
      </span>
      {workshop.duration_label && (
        <span className="inline-flex items-center gap-1.5">
          <FiClock size={13} /> {workshop.duration_label}
        </span>
      )}
      {workshop.venue && (
        <span className="inline-flex items-center gap-1.5">
          <FiMapPin size={13} /> {workshop.venue}
        </span>
      )}
    </div>
  );
}

export default function WorkshopCard({ workshop, dark, onEdit, onUpdated }: WorkshopCardProps) {
  const muted = festMuted(dark);
  return (
    <article className={`p-4 md:p-5 space-y-4 ${festCard(dark)}`}>
      <div className="flex flex-col sm:flex-row gap-4">
        <WorkshopPoster url={workshop.poster_url} title={workshop.title} dark={dark} className="w-full max-w-[160px] sm:w-32 aspect-[3/4]" />
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold leading-tight break-words">{workshop.title}</h3>
                <WorkshopStatusPill status={workshop.status} />
                {workshop.meeting_live && <LiveBadge />}
              </div>
              <WorkshopMeta workshop={workshop} dark={dark} />
              {workshop.summary && <p className={`text-sm line-clamp-2 ${dark ? 'text-gray-300' : 'text-gray-600'}`}>{workshop.summary}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" onClick={() => onEdit(workshop)} className={festGhostButton(dark)}>
                <FiEdit3 size={13} /> Edit
              </button>
              <Link href={`/admin/fest/workshops/${encodeURIComponent(workshop.workshop_id)}`} className={festGhostButton(dark)}>
                <FiUsers size={13} /> View registrations
              </Link>
            </div>
          </div>

          <ModeFees workshop={workshop} dark={dark} />
          <PaymentLinkTag url={workshop.payment_link} />
          <WorkshopStatsRow workshop={workshop} dark={dark} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <WorkshopStatusSwitch workshop={workshop} dark={dark} onUpdated={onUpdated} />
            <p className={`text-[11px] ${muted}`}>
              Order {workshop.sort_order} · Updated {formatIST(workshop.updated_at)}
            </p>
          </div>
        </div>
      </div>

      {workshop.modes.includes('ONLINE') && (
        <WorkshopMeetingPanel key={`${workshop.workshop_id}:${workshop.meeting_link ?? ''}`} workshop={workshop} dark={dark} onUpdated={onUpdated} />
      )}
    </article>
  );
}
