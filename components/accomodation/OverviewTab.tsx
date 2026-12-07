import React from 'react';
import { FiCheckCircle, FiClock, FiHome, FiMail, FiUsers, FiZap } from 'react-icons/fi';
import type { AccommodationBreakdownItem, AccommodationStats } from '@/types/accommodation';
import { cardCls } from './utils/styles';

interface Props {
  stats: AccommodationStats | null;
  isDarkMode: boolean;
  onOpenAutoAllot: () => void;
  onOpenBroadcast: () => void;
}

function Kpi({ dark, label, icon, tint, value, sub, subCls = 'text-gray-500', valueCls = '' }: any) {
  return (
    <div className={`p-5 rounded-3xl border ${cardCls(dark)}`}>
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</span>
        <div className={`p-2.5 rounded-xl ${tint}`}>{icon}</div>
      </div>
      <p className={`text-3xl font-black ${valueCls}`}>{value}</p>
      <p className={`text-xs mt-1 ${subCls}`}>{sub}</p>
    </div>
  );
}

function GenderCard({ dark, title, dot, bar, data }: any) {
  const pct = data.capacity > 0 ? Math.min(100, (data.occupancy / data.capacity) * 100) : 0;
  return (
    <div className={`p-6 rounded-3xl border ${cardCls(dark)}`}>
      <h3 className="text-lg font-black mb-4 flex items-center gap-2">
        <span className={`w-3 h-3 rounded-full ${dot}`} />
        {title}
      </h3>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm font-bold mb-1">
            <span>Allotted Occupancy</span>
            <span>{data.occupancy} / {data.capacity} Beds</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 h-3.5 rounded-full overflow-hidden">
            <div className={`${bar} h-full rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex justify-between text-xs text-gray-500 font-semibold pt-2 border-t border-gray-100 dark:border-gray-700">
          <span>Remaining Available (after requests): <strong>{data.available} beds</strong></span>
          <span>Allotted: <strong>{pct.toFixed(1)}%</strong></span>
        </div>
      </div>
    </div>
  );
}

function BreakdownCard({ dark, item }: { dark: boolean; item: AccommodationBreakdownItem }) {
  const isPro = item.variant === 'PRO';
  const isMale = item.gender === 'MALE';
  const pctAllotted = item.capacity > 0 ? Math.min(100, (item.allotted / item.capacity) * 100) : 0;
  const pctPending = item.capacity > 0 ? Math.min(100 - pctAllotted, (item.unallotted_requests / item.capacity) * 100) : 0;

  return (
    <div className={`p-5 rounded-3xl border ${cardCls(dark)}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${isPro ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
            {isPro ? 'Pro (Premium)' : 'Basic'}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isMale ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300'}`}>
            {item.gender}
          </span>
        </div>
        <span className="text-xs font-bold text-gray-500">{item.rooms} active room{item.rooms === 1 ? '' : 's'}</span>
      </div>

      <div className="w-full bg-gray-200 dark:bg-gray-700 h-3 rounded-full overflow-hidden flex mb-3">
        <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${pctAllotted}%` }} title={`Allotted: ${item.allotted}`} />
        <div className="bg-amber-400 h-full transition-all duration-500" style={{ width: `${pctPending}%` }} title={`Unallotted Requests: ${item.unallotted_requests}`} />
      </div>

      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        <div className={`p-2 rounded-xl ${dark ? 'bg-gray-900/60' : 'bg-gray-50'}`}>
          <p className="text-[10px] font-bold text-gray-500 uppercase">Total Sum</p>
          <p className="text-base font-black">{item.capacity}</p>
        </div>
        <div className={`p-2 rounded-xl ${dark ? 'bg-gray-900/60' : 'bg-gray-50'}`}>
          <p className="text-[10px] font-bold text-emerald-600 uppercase">Allotted</p>
          <p className="text-base font-black text-emerald-600">{item.allotted}</p>
        </div>
        <div className={`p-2 rounded-xl ${dark ? 'bg-gray-900/60' : 'bg-gray-50'}`}>
          <p className="text-[10px] font-bold text-amber-600 uppercase">Pending</p>
          <p className="text-base font-black text-amber-600">{item.unallotted_requests}</p>
        </div>
        <div className={`p-2 rounded-xl ${dark ? 'bg-gray-900/60' : 'bg-gray-50'}`}>
          <p className="text-[10px] font-bold text-teal-600 uppercase">Free</p>
          <p className={`text-base font-black ${item.available === 0 && item.capacity > 0 ? 'text-rose-500' : 'text-teal-600'}`}>{item.available}</p>
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ stats, isDarkMode: d, onOpenAutoAllot, onOpenBroadcast }: Props) {
  if (!stats) return null;
  const unallottedCount = stats.requests.unallotted_count ?? stats.requests.by_status?.REQUESTED ?? 0;
  const allottedCount = stats.requests.allotted_count ?? stats.rooms.current_occupancy;
  const notifiedCount = stats.requests.notified_count ?? 0;
  const breakdown = stats.breakdown || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Kpi dark={d} label="Total Room Beds" tint="bg-teal-50 dark:bg-teal-950/50 text-teal-600" icon={<FiHome size={20} />}
          value={stats.rooms.total_capacity} sub={`${stats.rooms.active_rooms} Active Rooms`} />
        <Kpi dark={d} label="Allotted Beds" tint="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600" icon={<FiCheckCircle size={20} />}
          value={allottedCount} valueCls="text-emerald-600 dark:text-emerald-400"
          sub={`${stats.rooms.physical_free ?? Math.max(0, stats.rooms.total_capacity - stats.rooms.current_occupancy)} physical beds free`} />
        <Kpi dark={d} label="Pending Requests" tint="bg-amber-50 dark:bg-amber-950/50 text-amber-600" icon={<FiClock size={20} />}
          value={unallottedCount} valueCls="text-amber-600 dark:text-amber-400" sub="Awaiting Room Allotment" />
        <Kpi dark={d} label="Net Available" tint="bg-blue-50 dark:bg-blue-950/50 text-blue-600" icon={<FiUsers size={20} />}
          value={stats.rooms.available_capacity} sub="After pending requests" />
        <Kpi dark={d} label="Emails Sent" tint="bg-violet-50 dark:bg-violet-950/50 text-violet-600" icon={<FiMail size={20} />}
          value={`${notifiedCount}/${allottedCount}`} sub={`${stats.requests.unnotified_count ?? Math.max(0, allottedCount - notifiedCount)} pending email`} />
      </div>

      {breakdown.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black">Capacity &amp; Requests by Room Type &amp; Gender</h2>
              <p className="text-xs text-gray-500">Sum of active room beds compared against allotted beds and unallotted user requests.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenAutoAllot}
                disabled={unallottedCount === 0}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white transition-all"
              >
                <FiZap size={14} /> Auto Allot Pending
              </button>
              <button
                onClick={onOpenBroadcast}
                disabled={allottedCount === 0}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition-all"
              >
                <FiMail size={14} /> Inform Allotted Users
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {breakdown.map((item) => (
              <BreakdownCard key={`${item.variant}#${item.gender}`} dark={d} item={item} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GenderCard dark={d} title="Male Accommodation" dot="bg-blue-500" bar="bg-blue-600" data={stats.rooms.male} />
        <GenderCard dark={d} title="Female Accommodation" dot="bg-pink-500" bar="bg-pink-600" data={stats.rooms.female} />
      </div>
    </div>
  );
}

export default React.memo(OverviewTab);
