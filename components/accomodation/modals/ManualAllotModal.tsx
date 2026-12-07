import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { allotRoom, unallotRoom } from '@/lib/accommodationService';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import ModalShell, { ModalFooter } from './ModalShell';
import { inputCls, labelCls } from '../utils/styles';

interface Props {
  request: FestAccommodationRequest;
  rooms: Room[];
  isDarkMode: boolean;
  onClose: () => void;
  onDone: () => void;
}

export default function ManualAllotModal({ request, rooms, isDarkMode, onClose, onDone }: Props) {
  const [roomId, setRoomId] = useState(request.room_id || '');
  const [submitting, setSubmitting] = useState(false);

  const matchingRooms = useMemo(
    () =>
      rooms
        .filter((r) => {
          if (r.status !== 'ACTIVE') return false;
          const roomVariant = r.variant || 'BASIC';
          if (roomVariant !== request.accommodation_variant) return false;
          if (request.gender && r.gender !== request.gender) return false;
          return true;
        })
        .sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true })),
    [rooms, request.accommodation_variant, request.gender]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId) return toast.error('Please select a room');
    if (roomId === request.room_id) {
      onClose();
      return;
    }
    setSubmitting(true);
    const id = toast.loading(request.allotted ? 'Updating room allotment...' : 'Allotting room...');
    try {
      const res = await allotRoom({ user_id: request.user_id, room_id: roomId });
      toast.success(res.message || 'Room allotted successfully', { id });
      onClose();
      onDone();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to allot room', { id });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnallot = async () => {
    if (!request.allotted || submitting) return;
    setSubmitting(true);
    const id = toast.loading('Removing room allotment...');
    try {
      const res = await unallotRoom({ user_id: request.user_id });
      toast.success(res.message || 'Room unallotted', { id });
      onClose();
      onDone();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to unallot room', { id });
    } finally {
      setSubmitting(false);
    }
  };

  const input = inputCls(isDarkMode);

  return (
    <ModalShell isDarkMode={isDarkMode} maxWidth="max-w-lg">
      <h3 className="text-xl font-black mb-1">{request.allotted ? 'Edit Room Allotment' : 'Manual Room Allotment'}</h3>
      <p className="text-xs text-gray-500 mb-4">
        Participant: <strong>{request.full_name}</strong> ({request.anwesha_id})
      </p>

      <form onSubmit={submit} className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-xs space-y-1">
          <p><strong>Opted Room Type:</strong> {request.accommodation_variant === 'PRO' ? 'Pro (Premium)' : 'Basic'}</p>
          <p><strong>Gender:</strong> {request.gender || 'Not specified'}</p>
          {request.college_name && <p><strong>College:</strong> {request.college_name}</p>}
          {request.room_number && <p><strong>Current Room:</strong> {request.room_number} {request.room_address ? `(${request.room_address})` : ''}</p>}
        </div>

        <div>
          <label className={labelCls}>Select Matching Room</label>
          <select value={roomId} onChange={(e) => setRoomId(e.target.value)} required className={input}>
            <option value="">-- Choose an active matching room --</option>
            {matchingRooms.map((r) => {
              const free = r.total_capacity - r.current_occupancy;
              const isCurrent = r.id === request.room_id;
              return (
                <option key={r.id} value={r.id} disabled={free <= 0 && !isCurrent}>
                  {r.room_number} ({r.address || 'Campus'}) — {free}/{r.total_capacity} Beds Free{isCurrent ? ' (Current)' : ''}
                </option>
              );
            })}
          </select>
          {matchingRooms.length === 0 && (
            <p className="text-xs text-rose-500 mt-1.5 font-semibold">
              No active {request.accommodation_variant === 'PRO' ? 'Pro' : 'Basic'} ({request.gender}) rooms found. Create or activate one first.
            </p>
          )}
        </div>

        <p className="text-[11px] text-gray-500">
          Note: Email is not sent automatically on allotment. Use &ldquo;Inform Allotted Users&rdquo; when ready to broadcast.
        </p>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
          {request.allotted ? (
            <button
              type="button"
              onClick={handleUnallot}
              disabled={submitting}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 disabled:opacity-50"
            >
              Unallot
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-700 hover:bg-gray-200">
              Cancel
            </button>
            <button type="submit" disabled={submitting || !roomId} className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 shadow-md">
              {submitting ? 'Saving...' : request.allotted ? 'Update Room' : 'Allot Room'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
