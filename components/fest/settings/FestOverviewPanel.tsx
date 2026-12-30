'use client';

import React from 'react';
import { FiCheckCircle, FiClock, FiCreditCard, FiHome, FiTag } from 'react-icons/fi';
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
import { count } from '@/lib/format';
import BarList from '@/components/ui/BarList';
import { totalOf, type ChartColor, type Slice } from '@/components/ui/chart';
import Donut from '@/components/ui/Donut';
import Section from '@/components/ui/Section';
import { Legend, PartsBar } from '@/components/ui/SplitBar';
import Stats from '@/components/ui/Stat';
import BedAvailabilityGrid from '../BedAvailabilityGrid';

const STATUS_COLORS: Record<EntitlementStatus, ChartColor> = { ACTIVE: 'good', PAYMENT_DUE: 'wait', CANCELLED: 'rest', REVOKED: 'bad' };

const slicesOf = (counts?: StatusCounts<EntitlementStatus>): Slice[] =>
  ENTITLEMENT_STATUSES.map((status) => ({ key: status, label: ENTITLEMENT_STATUS_LABELS[status], value: counts?.[status] || 0, color: STATUS_COLORS[status] }));

export default function FestOverviewPanel({ overview }: { overview: FestOverview; }) {
  const passes = slicesOf(overview.passes);
  const stays = BED_GENDERS.map((gender) => ({ gender, slices: slicesOf(overview.accommodation[gender]) }));
  const stayMax = Math.max(1, ...stays.map((stay) => totalOf(stay.slices)));
  const freeBeds = overview.beds.reduce((sum, entry) => sum + entry.available, 0);
  const { collected, online, offline } = overview.revenue;

  return (
    <div className="space-y-5">
      <Stats
        items={[
          { label: 'Revenue collected', value: formatINR(collected), note: 'All paid orders', icon: FiCreditCard },
          { label: 'Active passes', value: count(overview.passes.ACTIVE), icon: FiTag },
          { label: 'Payment due', value: count(overview.passes.PAYMENT_DUE), note: 'Passes not paid yet', icon: FiClock },
          { label: 'Paid orders', value: count(overview.orders.PAID), href: '/admin/fest/orders?status=PAID', icon: FiCheckCircle },
          { label: 'Free beds', value: count(freeBeds), note: 'Across active rooms', icon: FiHome },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Section title="Orders by status">
          <BarList
            items={ORDER_STATUSES.map((status) => ({
              key: status, label: ORDER_STATUS_LABELS[status], value: overview.orders[status] || 0, text: count(overview.orders[status]), href: `/admin/fest/orders?status=${status}`,
            }))}
          />
        </Section>
        <Section title="Where the revenue came in">
          <Donut
            slices={[
              { key: 'online', label: 'Online', value: online, text: formatINR(online), color: 'c1' },
              { key: 'offline', label: 'Marked paid by admins', value: offline, text: formatINR(offline), color: 'c2' },
            ]}
            center={{ value: formatINR(collected), label: 'collected' }}
            empty="No revenue yet."
          />
        </Section>
        <Section title={`${PASS_LABEL} by status`}>
          <Donut slices={passes} center={{ value: count(totalOf(passes)), label: 'issued' }} empty="No passes issued yet." />
        </Section>
        <Section title="Beds booked through passes">
          <div className="space-y-5">
            {stays.map(({ gender, slices }) => (
              <div key={gender}>
                <div className="mb-1.5 flex items-center justify-between text-sm"><span className="font-medium">{GENDER_LABELS[gender]}</span><span className="font-semibold tabular-nums">{count(totalOf(slices))}</span></div>
                <PartsBar slices={slices} max={stayMax} label={`Beds booked, ${GENDER_LABELS[gender]}`} />
              </div>
            ))}
            <Legend slices={passes} />
          </div>
        </Section>
      </div>

      <Section title="Beds in active rooms">
        <BedAvailabilityGrid beds={overview.beds} />
      </Section>
    </div>
  );
}
