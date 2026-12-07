import React, { useMemo, useState } from 'react';
import { FiSearch, FiUserPlus, FiZap } from 'react-icons/fi';
import type { FestAccommodationRequest } from '@/types/accommodation';
import { CHANNEL_LABELS } from '@/lib/festConstants';
import { cardCls, fmtDate } from './utils/styles';

interface Props {
  requests: FestAccommodationRequest[];
  isDarkMode: boolean;
  onManualAllot: (req: FestAccommodationRequest) => void;
  onOpenAutoAllot: () => void;
}

const variantLabel = (variant: string) => (variant === 'PRO' ? 'Pro (Premium)' : 'Basic');

function RequestsTab({ requests, isDarkMode: d, onManualAllot, onOpenAutoAllot }: Props) {
  const [search, setSearch] = useState('');
  const [variant, setVariant] = useState<'ALL' | 'BASIC' | 'PRO'>('ALL');
  const [gender, setGender] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');

  const unallotted = useMemo(() => requests.filter((r) => !r.allotted), [requests]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return unallotted.filter((r) => {
      if (variant !== 'ALL' && r.accommodation_variant !== variant) return false;
      if (gender !== 'ALL' && r.gender !== gender) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.anwesha_id.toLowerCase().includes(q) ||
        r.email_id.toLowerCase().includes(q) ||
        (r.college_name || '').toLowerCase().includes(q) ||
        (r.order_id || '').toLowerCase().includes(q) ||
        (r.form_id || '').toLowerCase().includes(q)
      );
    });
  }, [unallotted, variant, gender, search]);

  return (
    <div className="space-y-4">
      <div className={`p-4 rounded-2xl border flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between ${cardCls(d)}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Anwesha ID, email, college..."
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-teal-500 ${d ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
            />
          </div>

          <div className="flex items-center gap-1">
            {(['ALL', 'BASIC', 'PRO'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setVariant(v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${variant === v ? 'bg-teal-600 text-white' : d ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
              >
                {v === 'ALL' ? 'All Rooms' : variantLabel(v)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(['ALL', 'MALE', 'FEMALE'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGender(g)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${gender === g ? 'bg-teal-600 text-white' : d ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onOpenAutoAllot}
          disabled={unallotted.length === 0}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white transition-all shadow-md whitespace-nowrap"
        >
          <FiZap size={16} />
          Auto Allot ({unallotted.length})
        </button>
      </div>

      <div className={`rounded-3xl border overflow-hidden shadow-sm ${d ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`border-b text-xs font-extrabold uppercase tracking-wider ${d ? 'bg-gray-900/50 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
              <tr>
                {['Participant', 'Contact & College', 'Opted Room', 'Gender', 'Source', 'Payment Status', 'Requested On'].map((h) => (
                  <th key={h} className="p-4">{h}</th>
                ))}
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-gray-500 font-medium">
                    {unallotted.length === 0
                      ? 'All opted users have been allotted rooms!'
                      : 'No accommodation requests match your filters.'}
                  </td>
                </tr>
              ) : (
                filtered.map((req) => (
                  <tr key={req.user_id} className="hover:bg-teal-50/20 dark:hover:bg-teal-950/20 transition-colors">
                    <td className="p-4">
                      <div className="font-bold">{req.full_name}</div>
                      <div className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">{req.anwesha_id}</div>
                    </td>
                    <td className="p-4 text-xs">
                      <div className="font-medium">{req.email_id}</div>
                      {req.phone_number && <div className="text-gray-500">{req.phone_number}</div>}
                      {req.college_name && <div className="text-gray-500 truncate max-w-[220px]">{req.college_name}</div>}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${req.accommodation_variant === 'PRO' ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
                        {variantLabel(req.accommodation_variant)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${req.gender === 'MALE' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300'}`}>
                        {req.gender || 'UNKNOWN'}
                      </span>
                    </td>
                    <td className="p-4 text-xs">
                      <span className="font-semibold">{CHANNEL_LABELS[req.source] || req.source}</span>
                      {req.order_id && <div className="text-[11px] font-mono text-gray-500">{req.order_id}</div>}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${req.accommodation_status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
                        {req.accommodation_status === 'ACTIVE' ? 'PAID' : 'PAY LATER'}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-gray-500">{fmtDate(req.created_at || '')}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => onManualAllot(req)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
                      >
                        <FiUserPlus size={14} /> Allot Room
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={`p-4 border-t text-xs font-semibold ${d ? 'bg-gray-900/30 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-100 text-gray-600'}`}>
          Showing <span className="font-bold text-teal-600 dark:text-teal-400">{filtered.length}</span> of <span className="font-bold">{unallotted.length}</span> unallotted request(s)
        </div>
      </div>
    </div>
  );
}

export default React.memo(RequestsTab);
