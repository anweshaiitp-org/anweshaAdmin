import React, { useMemo } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiClock, FiDollarSign, FiShoppingCart, FiUsers } from 'react-icons/fi';
import type { AdminFestFormDetail } from '@/types/fest';
import { ACCOMMODATION_LABELS, GENDER_LABELS, MEMBER_STATUS_LABELS, MEMBER_STATUSES } from '@/lib/festConstants';
import { formatINR, formatIST } from '@/lib/festFormat';
import StatTile from '@/components/fest/StatTile';
import { festCard, festDivide, festMuted, festTableHead } from '@/components/fest/styles';
import { countMembersByStatus, summarizeAmounts, summarizeBeds } from './festFormStats';

interface FestFormSummaryProps {
  detail: AdminFestFormDetail;
  dark: boolean;
  onShowOverdue: () => void;
}

export default function FestFormSummary({ detail, dark, onShowOverdue }: FestFormSummaryProps) {
  const memberCounts = useMemo(() => countMembersByStatus(detail.members), [detail.members]);
  const amounts = useMemo(() => summarizeAmounts(detail), [detail]);
  const beds = useMemo(() => summarizeBeds(detail.members), [detail.members]);
  const hasBeds = beds.some((row) => row.booked || row.due || row.pending);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {MEMBER_STATUSES.map((status) => (
          <StatTile
            key={status}
            dark={dark}
            label={MEMBER_STATUS_LABELS[status]}
            value={memberCounts[status]}
            icon={status === 'REGISTERED' ? FiCheckCircle : FiUsers}
            tone={status === 'REGISTERED' ? 'emerald' : status === 'PENDING' ? 'amber' : status === 'CANCELLED' ? 'rose' : 'gray'}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatTile dark={dark} label="Paid" value={formatINR(amounts.paid)} icon={FiDollarSign} tone="emerald" />
        <StatTile dark={dark} label="Due (pay later)" value={formatINR(amounts.due)} icon={FiClock} tone="sky" hint={detail.form.payment_due_at ? `Due ${formatIST(detail.form.payment_due_at)}` : undefined} />
        <StatTile
          dark={dark}
          label="Overdue"
          value={formatINR(amounts.overdue)}
          icon={FiAlertTriangle}
          tone="rose"
          hint={`${amounts.overdueOrders} order${amounts.overdueOrders === 1 ? '' : 's'}`}
          onClick={amounts.overdueOrders ? onShowOverdue : undefined}
        />
        <StatTile dark={dark} label="In checkout" value={formatINR(amounts.inCheckout)} icon={FiShoppingCart} tone="amber" hint="Unpaid, holding beds" />
        <StatTile dark={dark} label="Refund required" value={formatINR(amounts.refund)} icon={FiAlertTriangle} tone={amounts.refund ? 'rose' : 'gray'} />
      </div>

      <section className={`overflow-hidden ${festCard(dark)}`}>
        <div className="p-5 pb-3">
          <h3 className="text-sm font-bold">Beds by variant and gender</h3>
          <p className={`text-xs ${festMuted(dark)}`}>Booked beds are confirmed; payment due beds belong to pay-later orders; requested beds are on draft or in-checkout members.</p>
        </div>
        {!hasBeds ? (
          <p className={`px-5 pb-5 text-sm ${festMuted(dark)}`}>No members have requested accommodation.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={festTableHead(dark)}>
                <tr>
                  <th className="py-2.5 px-5">Variant</th>
                  <th className="py-2.5 px-5">Gender</th>
                  <th className="py-2.5 px-5 text-right">Booked</th>
                  <th className="py-2.5 px-5 text-right">Payment due</th>
                  <th className="py-2.5 px-5 text-right">Requested</th>
                  <th className="py-2.5 px-5">Rooms</th>
                </tr>
              </thead>
              <tbody className={festDivide(dark)}>
                {beds.map((row) => (
                  <tr key={`${row.variant}-${row.gender}`}>
                    <td className="py-2.5 px-5 font-semibold">{ACCOMMODATION_LABELS[row.variant]}</td>
                    <td className="py-2.5 px-5">{GENDER_LABELS[row.gender]}</td>
                    <td className="py-2.5 px-5 text-right tabular-nums text-emerald-500 font-semibold">{row.booked}</td>
                    <td className="py-2.5 px-5 text-right tabular-nums text-amber-500 font-semibold">{row.due}</td>
                    <td className="py-2.5 px-5 text-right tabular-nums">{row.pending}</td>
                    <td className={`py-2.5 px-5 text-xs ${festMuted(dark)}`}>{row.rooms.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
