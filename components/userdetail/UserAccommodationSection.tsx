'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiCheckCircle,
  FiClock,
  FiHome,
  FiMail,
  FiRefreshCw,
  FiUserCheck,
  FiXCircle
} from 'react-icons/fi';
import { SectionCard, SectionHeader, StatusBadge } from './SharedUI';
import {
  allotRoom,
  fetchAccommodationRequests,
  fetchRooms,
  unallotRoom
} from '@/lib/accommodationService';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';

interface UserAccommodationSectionProps {
  isDark: boolean;
  userId: string;
  anweshaId?: string;
  gender?: string;
  userName?: string;
}

export default function UserAccommodationSection({
  isDark,
  userId,
  anweshaId
}: UserAccommodationSectionProps) {
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<FestAccommodationRequest | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, roomsRes] = await Promise.all([
        fetchAccommodationRequests({ search: anweshaId || userId }).catch(() => ({ requests: [] })),
        fetchRooms().catch(() => ({ rooms: [] }))
      ]);
      const match = (reqRes.requests || []).find(
        (r) => r.user_id === userId || (anweshaId && r.anwesha_id === anweshaId)
      );
      setRecord(match || null);
      setSelectedRoomId(match?.room_id || '');
      setRooms(roomsRes.rooms || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load accommodation information');
    } finally {
      setLoading(false);
    }
  }, [userId, anweshaId]);

  useEffect(() => {
    if (userId) load();
  }, [userId, load]);

  const matchingRooms = useMemo(() => {
    if (!record) return [];
    return rooms
      .filter(
        (r) =>
          r.status === 'ACTIVE' &&
          (r.variant || 'BASIC') === record.accommodation_variant &&
          (!record.gender || r.gender === record.gender)
      )
      .sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true }));
  }, [rooms, record]);

  const handleAllot = async () => {
    if (!record || !selectedRoomId) return toast.error('Please select a matching room');
    setBusy(true);
    const id = toast.loading(record.allotted ? 'Updating room...' : 'Allotting room...');
    try {
      const res = await allotRoom({ user_id: record.user_id, room_id: selectedRoomId });
      toast.success(res.message || 'Room allotted', { id });
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to allot room', { id });
    } finally {
      setBusy(false);
    }
  };

  const handleUnallot = async () => {
    if (!record?.allotted) return;
    if (!window.confirm(`Remove room ${record.room_number || ''} allotment?`)) return;
    setBusy(true);
    const id = toast.loading('Removing room allotment...');
    try {
      const res = await unallotRoom({ user_id: record.user_id });
      toast.success(res.message || 'Unallotted', { id });
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to unallot', { id });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard isDark={isDark}>
      <SectionHeader
        title="Accommodation Request & Allotment"
        icon={FiHome}
        subtitle="Fest stay request, room assignment, and email notification status"
        action={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
              isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <FiRefreshCw className={loading ? 'animate-spin' : ''} size={13} />
            Refresh
          </button>
        }
      />

      {loading ? (
        <div className="py-10 text-center text-sm text-gray-500">Loading accommodation details...</div>
      ) : !record ? (
        <div className="py-8 text-center text-sm text-gray-500">
          This user has not opted for on-campus accommodation yet.
        </div>
      ) : (
        <div className="space-y-4">
          <div className={`p-4 rounded-2xl border grid grid-cols-2 md:grid-cols-4 gap-4 text-xs ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <div>
              <p className="text-gray-500 uppercase font-bold">Opted Type</p>
              <p className="text-sm font-black mt-0.5">
                {record.accommodation_variant === 'PRO' ? 'Pro (Premium)' : 'Basic'} · {record.gender || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-gray-500 uppercase font-bold">Booking Status</p>
              <div className="mt-1"><StatusBadge status={record.accommodation_status} /></div>
            </div>
            <div>
              <p className="text-gray-500 uppercase font-bold">Allotted Room</p>
              {record.allotted ? (
                <p className="text-sm font-black text-emerald-500 mt-0.5 flex items-center gap-1">
                  <FiCheckCircle size={14} /> {record.room_number} {record.room_address ? `(${record.room_address})` : ''}
                </p>
              ) : (
                <p className="text-sm font-bold text-amber-500 mt-0.5 flex items-center gap-1">
                  <FiClock size={14} /> Pending Allotment
                </p>
              )}
            </div>
            <div>
              <p className="text-gray-500 uppercase font-bold">Email Notification</p>
              <p className="text-sm font-bold mt-0.5 flex items-center gap-1">
                <FiMail size={14} />
                {record.room_notified_at ? `Sent (${new Date(record.room_notified_at).toLocaleDateString()})` : 'Not sent yet'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                Assign / Change Room
              </label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                  isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                <option value="">-- Choose active matching room --</option>
                {matchingRooms.map((r) => {
                  const free = r.total_capacity - r.current_occupancy;
                  const isCurrent = r.id === record.room_id;
                  return (
                    <option key={r.id} value={r.id} disabled={free <= 0 && !isCurrent}>
                      {r.room_number} ({r.address || 'Campus'}) — {free}/{r.total_capacity} free{isCurrent ? ' (Current)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <button
              type="button"
              onClick={handleAllot}
              disabled={busy || !selectedRoomId || selectedRoomId === record.room_id}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white flex items-center justify-center gap-1.5"
            >
              <FiUserCheck size={14} />
              {record.allotted ? 'Update Room' : 'Allot Room'}
            </button>
            {record.allotted && (
              <button
                type="button"
                onClick={handleUnallot}
                disabled={busy}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <FiXCircle size={14} />
                Unallot
              </button>
            )}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
