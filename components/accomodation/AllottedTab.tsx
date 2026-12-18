import React, { useMemo, useState } from 'react';
import { FiCheck, FiDownload, FiEdit2, FiMail, FiSearch, FiXCircle } from 'react-icons/fi';
import type { FestAccommodationRequest } from '@/types/accommodation';
import { exportToCSV, exportToPDF } from './utils/exportAllotted';
import { cardCls, fmtDate } from './utils/styles';

interface Props {
  requests: FestAccommodationRequest[];
  isDarkMode: boolean;
  onEditAllotment: (req: FestAccommodationRequest) => void;
  onUnallot: (req: FestAccommodationRequest) => void;
  onOpenBroadcast: () => void;
}

function AllottedTab({ requests, isDarkMode: d, onEditAllotment, onUnallot, onOpenBroadcast }: Props) {
  const [search, setSearch] = useState('');
  const [variant, setVariant] = useState<'ALL' | 'BASIC' | 'PRO'>('ALL');
  const [gender, setGender] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');
  const [notifyFilter, setNotifyFilter] = useState<'ALL' | 'NOTIFIED' | 'UNNOTIFIED'>('ALL');

  const allotted = useMemo(() => requests.filter((r) => r.allotted), [requests]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return allotted.filter((r) => {
      if (variant !== 'ALL' && r.accommodation_variant !== variant) return false;
      if (gender !== 'ALL' && r.gender !== gender) return false;
      if (notifyFilter === 'NOTIFIED' && !r.room_notified_at) return false;
      if (notifyFilter === 'UNNOTIFIED' && r.room_notified_at) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.anwesha_id.toLowerCase().includes(q) ||
        r.email_id.toLowerCase().includes(q) ||
        (r.room_number || '').toLowerCase().includes(q) ||
        (r.room_address || '').toLowerCase().includes(q) ||
        (r.college_name || '').toLowerCase().includes(q)
      );
    });
  }, [allotted, variant, gender, notifyFilter, search]);

  return (
    <div className="space-y-4">
      <div className={`p-5 rounded-3xl border flex flex-col xl:flex-row gap-4 items-start xl:items-center justify-between ${cardCls(d)}`}>
        <div>
          <h3 className="text-lg font-black">Allotted Students Directory</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Edit room assignments, export CSV/PDF reports, or broadcast room details via email to allotted users only.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={onOpenBroadcast}
            disabled={allotted.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white transition-all shadow-md"
          >
            <FiMail size={16} /> Inform Allotted Users
          </button>
          <button onClick={() => exportToCSV(filtered)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-md">
            <FiDownload size={16} /> Export CSV
          </button>
          <button onClick={() => exportToPDF(filtered)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-teal-600 hover:bg-teal-700 text-white transition-all shadow-md">
            <FiDownload size={16} /> Export PDF
          </button>
        </div>
      </div>

      <div className={`p-4 rounded-2xl border flex flex-wrap gap-3 items-center justify-between ${cardCls(d)}`}>
        <div className="relative w-full sm:w-72">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, room, Anwesha ID..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-teal-500 ${d ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['ALL', 'BASIC', 'PRO'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setVariant(v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${variant === v ? 'bg-teal-600 text-white' : d ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
            >
              {v === 'ALL' ? 'All Types' : v === 'PRO' ? 'Pro (Premium)' : 'Basic'}
            </button>
          ))}
          {(['ALL', 'MALE', 'FEMALE'] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGender(g)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${gender === g ? 'bg-teal-600 text-white' : d ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
            >
              {g}
            </button>
          ))}
          {(['ALL', 'UNNOTIFIED', 'NOTIFIED'] as const).map((n) => (
            <button
              key={n}
              onClick={() => setNotifyFilter(n)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${notifyFilter === n ? 'bg-violet-600 text-white' : d ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
            >
              {n === 'ALL' ? 'All Emails' : n === 'NOTIFIED' ? 'Emailed' : 'Not Emailed'}
            </button>
          ))}
        </div>
      </div>

      <div className={`rounded-3xl border overflow-hidden shadow-sm ${d ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`border-b text-xs font-extrabold uppercase tracking-wider ${d ? 'bg-gray-900/50 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
              <tr>
                {['Participant', 'Contact & College', 'Type & Gender', 'Allotted Room', 'Payment', 'Email Status'].map((h) => (
                  <th key={h} className="p-4">{h}</th>
                ))}
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-gray-500 font-medium">
                    No allotted accommodations match your filters.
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
                      {req.college_name && <div className="text-gray-500 truncate max-w-[200px]">{req.college_name}</div>}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${req.accommodation_variant === 'PRO' ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
                          {req.accommodation_variant === 'PRO' ? 'Pro' : 'Basic'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${req.gender === 'MALE' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300'}`}>
                          {req.gender}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 font-black text-xs">
                        {req.room_number || req.room_id}
                      </span>
                      {req.room_address && <div className="text-[11px] text-gray-500 mt-1">{req.room_address}</div>}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${req.accommodation_status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {req.accommodation_status === 'ACTIVE' ? 'PAID' : 'PAY LATER'}
                      </span>
                    </td>
                    <td className="p-4 text-xs">
                      {req.room_notified_at ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                          <FiCheck size={12} /> Sent {fmtDate(req.room_notified_at)}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 font-bold">
                          Not Sent
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => onEditAllotment(req)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300 transition-all"
                        >
                          <FiEdit2 size={12} /> Edit Room
                        </button>
                        <button
                          onClick={() => onUnallot(req)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 transition-all"
                        >
                          <FiXCircle size={12} /> Unallot
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={`p-4 border-t text-xs font-semibold ${d ? 'bg-gray-900/30 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-100 text-gray-600'}`}>
          Showing <span className="font-bold text-teal-600 dark:text-teal-400">{filtered.length}</span> of <span className="font-bold">{allotted.length}</span> allotted student(s)
        </div>
      </div>
    </div>
  );
}

export default React.memo(AllottedTab);
