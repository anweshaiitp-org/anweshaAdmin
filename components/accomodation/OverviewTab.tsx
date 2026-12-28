import React from 'react';
import { FiCheckCircle, FiClock, FiHome, FiUsers, FiZap } from 'react-icons/fi';
import type { AccommodationBreakdownItem, AccommodationStats } from '@/types/accommodation';
import { cardCls } from './utils/styles';

interface Props {
  stats: AccommodationStats | null;
  isDarkMode: boolean;
  onOpenAutoAllot: () => void;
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

function BreakdownCard({ dark, item }: { dark: boolean; item: AccommodationBreakdownItem }) {
  const isMale = item.gender === 'MALE';
  const pctAllotted = item.capacity > 0 ? Math.min(100, (item.allotted / item.capacity) * 100) : 0;
  const pctPending = item.capacity > 0 ? Math.min(100 - pctAllotted, (item.unallotted_requests / item.capacity) * 100) : 0;

  return (
    <div className={`p-5 rounded-3xl border ${cardCls(dark)}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isMale ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300'}`}>
          {item.gender}
        </span>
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

function OverviewTab({ stats, isDarkMode: d, onOpenAutoAllot }: Props) {
  if (!stats) return null;
  const unallottedCount = stats.requests.unallotted_count ?? stats.requests.by_status?.REQUESTED ?? 0;
  const allottedCount = stats.requests.allotted_count ?? stats.rooms.current_occupancy;
  const breakdown = stats.breakdown || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi dark={d} label="Total Room Beds" tint="bg-teal-50 dark:bg-teal-950/50 text-teal-600" icon={<FiHome size={20} />}
          value={stats.rooms.total_capacity} sub={`${stats.rooms.active_rooms} Active Rooms`} />
        <Kpi dark={d} label="Allotted Beds" tint="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600" icon={<FiCheckCircle size={20} />}
          value={allottedCount} valueCls="text-emerald-600 dark:text-emerald-400"
          sub={`${stats.rooms.physical_free ?? Math.max(0, stats.rooms.total_capacity - stats.rooms.current_occupancy)} physical beds free`} />
        <Kpi dark={d} label="Pending Requests" tint="bg-amber-50 dark:bg-amber-950/50 text-amber-600" icon={<FiClock size={20} />}
          value={unallottedCount} valueCls="text-amber-600 dark:text-amber-400" sub="Awaiting Room Allotment" />
        <Kpi dark={d} label="Net Available" tint="bg-blue-50 dark:bg-blue-950/50 text-blue-600" icon={<FiUsers size={20} />}
          value={stats.rooms.available_capacity} sub="After pending requests" />
      </div>

      {breakdown.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black">Capacity &amp; Requests by Gender</h2>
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
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {breakdown.map((item) => (
              <BreakdownCard key={item.gender} dark={d} item={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default React.memo(OverviewTab);
