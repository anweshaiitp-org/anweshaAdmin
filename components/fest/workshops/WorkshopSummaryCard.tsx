'use client';

import React from 'react';
import type { AdminWorkshop } from '@/types/workshops';
import { formatIST } from '@/lib/festFormat';
import { festCard, festMuted } from '../styles';
import { LiveBadge, ModeFees, PaymentLinkTag, WorkshopPoster, WorkshopStatusPill } from './WorkshopBadges';
import { WorkshopMeta, WorkshopStatsRow } from './WorkshopCard';
import WorkshopMeetingPanel from './WorkshopMeetingPanel';
import WorkshopStatusSwitch from './WorkshopStatusSwitch';

interface WorkshopSummaryCardProps {
  workshop: AdminWorkshop;
  dark: boolean;
  onUpdated: (workshop: AdminWorkshop) => void;
}

export default function WorkshopSummaryCard({ workshop, dark, onUpdated }: WorkshopSummaryCardProps) {
  const muted = festMuted(dark);
  return (
    <section className={`p-4 md:p-5 space-y-4 ${festCard(dark)}`}>
      <div className="flex flex-col sm:flex-row gap-4">
        <WorkshopPoster url={workshop.poster_url} title={workshop.title} dark={dark} className="w-full max-w-[160px] sm:w-36 aspect-[3/4]" />
        <div className="flex-1 min-w-0 space-y-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold leading-tight break-words">{workshop.title}</h2>
              <WorkshopStatusPill status={workshop.status} />
              {workshop.meeting_live && <LiveBadge />}
            </div>
            <WorkshopMeta workshop={workshop} dark={dark} />
            {workshop.summary && <p className={`text-sm ${dark ? 'text-gray-300' : 'text-gray-600'}`}>{workshop.summary}</p>}
          </div>
          <ModeFees workshop={workshop} dark={dark} />
          <PaymentLinkTag url={workshop.payment_link} />
          <WorkshopStatsRow workshop={workshop} dark={dark} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <WorkshopStatusSwitch workshop={workshop} dark={dark} onUpdated={onUpdated} />
            <p className={`text-[11px] ${muted}`}>
              <span className="font-mono">{workshop.workshop_id}</span> · Created {formatIST(workshop.created_at)}
            </p>
          </div>
        </div>
      </div>
      {workshop.modes.includes('ONLINE') && (
        <WorkshopMeetingPanel key={`${workshop.workshop_id}:${workshop.meeting_link ?? ''}`} workshop={workshop} dark={dark} onUpdated={onUpdated} />
      )}
    </section>
  );
}
