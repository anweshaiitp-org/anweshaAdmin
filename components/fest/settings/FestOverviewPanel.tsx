'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { FiCreditCard, FiDollarSign, FiHome, FiTag, FiTrendingUp, FiWifi } from 'react-icons/fi';
import type { EntitlementStatus, FestOverview, StatusCounts } from '@/types/fest';
import {
  BED_GENDERS,
  ENTITLEMENT_STATUS_LABELS,
  ENTITLEMENT_STATUSES,
  GENDER_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PASS_LABEL
} from '@/lib/festConstants';
import { formatINR } from '@/lib/festFormat';
import BedAvailabilityGrid from '../BedAvailabilityGrid';
import StatTile from '../StatTile';
import { festCard, festMuted } from '../styles';

const STATUS_COLORS: Record<EntitlementStatus, string> = {
  ACTIVE: 'bg-emerald-500',
  PAYMENT_DUE: 'bg-amber-500',
  CANCELLED: 'bg-gray-400',
  REVOKED: 'bg-rose-500'
};

const sumCounts = (counts?: StatusCounts<EntitlementStatus>) =>
  ENTITLEMENT_STATUSES.reduce((sum, status) => sum + (counts?.[status] || 0), 0);

function StackedBar({ label, counts, max }: { label: string; counts?: StatusCounts<EntitlementStatus>; max: number; }) {
  const total = sumCounts(counts);
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold mb-1">
        <span>{label}</span>
        <span className="tabular-nums">{total}</span>
      </div>
      <div className="h-3 rounded-full overflow-hidden flex bg-surface-2" style={{ width: '100%' }}>
        {ENTITLEMENT_STATUSES.map((status) => {
          const value = counts?.[status] || 0;
          if (!value || !max) return null;
          return (
            <div
              key={status}
              className={`${STATUS_COLORS[status]} h-full transition-all duration-500`}
              style={{ width: `${(value / max) * 100}%` }}
              title={`${ENTITLEMENT_STATUS_LABELS[status]}: ${value}`}
            />
          );
        })}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className={`flex flex-wrap gap-3 text-xs ${festMuted()}`}>
      {ENTITLEMENT_STATUSES.map((status) => (
        <span key={status} className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${STATUS_COLORS[status]}`} />
          {ENTITLEMENT_STATUS_LABELS[status]}
        </span>
      ))}
    </div>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className={`p-5 ${festCard()}`}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {subtitle && <p className={`text-xs mb-4 ${festMuted()}`}>{subtitle}</p>}
      {children}
    </section>
  );
}

export default function FestOverviewPanel({ overview }: { overview: FestOverview; }) {
  const router = useRouter();
  const activePasses = overview.passes.ACTIVE || 0;
  const duePasses = overview.passes.PAYMENT_DUE || 0;
  const stayMax = Math.max(1, ...BED_GENDERS.map((gender) => sumCounts(overview.accommodation[gender])));
  const freeBeds = overview.beds.reduce((sum, entry) => sum + entry.available, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatTile label="Revenue collected" value={formatINR(overview.revenue.collected)} icon={FiDollarSign} tone="emerald" hint="All paid orders" />
        <StatTile label="Online" value={formatINR(overview.revenue.online)} icon={FiWifi} tone="sky" />
        <StatTile label="Offline" value={formatINR(overview.revenue.offline)} icon={FiCreditCard} tone="amber" hint="Marked paid by admins" />
        <StatTile label="Active passes" value={activePasses} icon={FiTag} tone="violet" hint={`${duePasses} payment due`} />
        <StatTile label="Free beds" value={freeBeds} icon={FiHome} tone="gray" hint="Across active rooms" />
      </div>

      <Panel title="Orders by status" subtitle="Click a status to open those orders.">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {ORDER_STATUSES.map((status) => (
            <StatTile
              key={status}
              label={ORDER_STATUS_LABELS[status]}
              value={overview.orders[status] || 0}
              icon={FiTrendingUp}
              tone={status === 'REFUND_REQUIRED' ? 'rose' : status === 'PAID' ? 'emerald' : status === 'PAY_LATER' ? 'sky' : status === 'PENDING_PAYMENT' ? 'amber' : 'gray'}
              onClick={() => router.push(`/admin/fest/orders?status=${status}`)}
            />
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel title="Passes" subtitle="Issued passes split by status.">
          <div className="space-y-4">
            <StackedBar label={PASS_LABEL} counts={overview.passes} max={Math.max(1, sumCounts(overview.passes))} />
            <Legend />
          </div>
        </Panel>
        <Panel title="Accommodation bookings" subtitle="Beds booked through passes, by gender.">
          <div className="space-y-4">
            {BED_GENDERS.map((gender) => (
              <StackedBar key={gender} label={GENDER_LABELS[gender]} counts={overview.accommodation[gender]} max={stayMax} />
            ))}
            <Legend />
          </div>
        </Panel>
      </div>

      <Panel title="Bed availability" subtitle="Live capacity of active rooms by gender.">
        <BedAvailabilityGrid beds={overview.beds} />
      </Panel>
    </div>
  );
}
