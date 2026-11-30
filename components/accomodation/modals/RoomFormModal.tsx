import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle } from 'react-icons/fi';
import { createRoom, updateRoom } from '@/lib/accommodationService';
import type { Room } from '@/types/accommodation';
import type { AccommodationVariant } from '@/types/fest';
import { ACCOMMODATION_HINTS, ACCOMMODATION_LABELS, ACCOMMODATION_VARIANTS } from '@/lib/festConstants';
import { errorMessage } from '@/lib/festFormat';
import ModalShell, { ModalFooter } from './ModalShell';
import { inputCls, labelCls } from '../utils/styles';

interface Props {
  room: Room | null;
  isDarkMode: boolean;
  onClose: () => void;
  onDone: () => void;
}

type Gender = Room['gender'];
type RoomStatus = Room['status'];

const PRO_CAPACITY = 2;
const DEFAULT_BASIC_CAPACITY = 4;

export default function RoomFormModal({ room, isDarkMode, onClose, onDone }: Props) {
  const [form, setForm] = useState({
    room_number: room?.room_number ?? '',
    gender: room?.gender ?? ('MALE' as Gender),
    variant: room?.variant ?? ('BASIC' as AccommodationVariant),
    total_capacity: room?.total_capacity ?? DEFAULT_BASIC_CAPACITY,
    address: room?.address ?? '',
    status: room?.status ?? ('ACTIVE' as RoomStatus)
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));

  const occupied = (room?.current_occupancy || 0) > 0;
  const lockedFieldChanged = occupied && room && (form.gender !== room.gender || form.variant !== (room.variant ?? 'BASIC'));

  const chooseVariant = (variant: AccommodationVariant) =>
    setForm((current) => {
      if (variant === current.variant) return current;
      if (variant === 'PRO') return { ...current, variant, total_capacity: PRO_CAPACITY };
      const restored = room && (room.variant ?? 'BASIC') === 'BASIC' ? room.total_capacity : DEFAULT_BASIC_CAPACITY;
      return { ...current, variant, total_capacity: current.total_capacity === PRO_CAPACITY ? restored : current.total_capacity };
    });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.room_number.trim()) {
      toast.error('Room number is required');
      return;
    }
    setSubmitting(true);
    setError('');
    const id = toast.loading(room ? 'Updating room...' : 'Creating new room...');
    try {
      const payload = {
        room_number: form.room_number.trim(),
        gender: form.gender,
        variant: form.variant,
        total_capacity: Number(form.total_capacity),
        address: form.address.trim(),
        status: form.status
      };
      if (room) await updateRoom({ room_id: room.id, ...payload });
      else await createRoom(payload);
      toast.success(room ? 'Room updated successfully' : 'Room created successfully', { id });
      onClose();
      onDone();
    } catch (err) {
      const message = errorMessage(err, 'Failed to save room');
      setError(message);
      toast.error(message, { id });
    } finally {
      setSubmitting(false);
    }
  };

  const input = inputCls(isDarkMode);

  return (
    <ModalShell isDarkMode={isDarkMode}>
      <h3 className="text-xl font-black mb-1">{room ? 'Edit Room' : 'Add New Room'}</h3>
      <p className="text-xs text-gray-500 mb-4">Beds from active rooms are assigned automatically when passes with accommodation are bought.</p>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Room Number / Name</label>
          <input type="text" required value={form.room_number} onChange={(e) => set('room_number', e.target.value)} placeholder="e.g. Block-B Room 204" className={input} />
        </div>

        <div>
          <label className={labelCls}>Variant</label>
          <div className="grid grid-cols-2 gap-2">
            {ACCOMMODATION_VARIANTS.map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => chooseVariant(variant)}
                aria-pressed={form.variant === variant}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  form.variant === variant
                    ? 'border-teal-500 bg-teal-500/10'
                    : isDarkMode
                    ? 'border-gray-700 bg-gray-900 hover:border-gray-600'
                    : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                }`}
              >
                <span className={`block text-sm font-bold ${form.variant === variant ? 'text-teal-600 dark:text-teal-400' : ''}`}>{ACCOMMODATION_LABELS[variant]}</span>
                <span className="block text-[11px] text-gray-500">{ACCOMMODATION_HINTS[variant]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Gender</label>
            <select value={form.gender} onChange={(e) => set('gender', e.target.value as Gender)} className={input}>
              <option value="MALE">MALE</option>
              <option value="FEMALE">FEMALE</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Total Capacity (Beds)</label>
            <input type="number" required min={1} max={500} value={form.total_capacity} onChange={(e) => set('total_capacity', Number(e.target.value))} className={input} />
            {form.variant === 'PRO' && form.total_capacity !== PRO_CAPACITY && <p className="text-[11px] text-amber-500 mt-1">Pro rooms normally have 2 beds.</p>}
          </div>
        </div>

        {occupied && (
          <p className={`flex items-start gap-2 text-xs font-medium ${lockedFieldChanged ? 'text-amber-500' : 'text-gray-500'}`}>
            <FiAlertTriangle size={13} className="mt-0.5 shrink-0" />
            {room?.current_occupancy} bed(s) are occupied. Gender and variant can only be changed while the room is empty.
          </p>
        )}

        <div>
          <label className={labelCls}>Hostel / Location Address</label>
          <input type="text" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="e.g. Aryabhatta Hostel, 2nd Floor" className={input} />
        </div>

        <div>
          <label className={labelCls}>Status</label>
          <select value={form.status} onChange={(e) => set('status', e.target.value as RoomStatus)} className={input}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        {error && <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs font-semibold">{error}</div>}

        <ModalFooter onCancel={onClose} submitting={submitting} submitLabel="Save Room" submittingLabel="Saving..." />
      </form>
    </ModalShell>
  );
}
