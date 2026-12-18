import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiLayers, FiTrash2 } from 'react-icons/fi';
import { createRoom, deleteRoom, updateRoom } from '@/lib/accommodationService';
import type { Room } from '@/types/accommodation';
import type { AccommodationVariant } from '@/types/fest';
import { ACCOMMODATION_HINTS, ACCOMMODATION_LABELS, ACCOMMODATION_VARIANTS } from '@/lib/festConstants';
import { errorMessage } from '@/lib/festFormat';
import ModalShell from './ModalShell';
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
const MAX_ROOMS = 200;

export default function RoomFormModal({ room, isDarkMode, onClose, onDone }: Props) {
  const [form, setForm] = useState({
    room_number: room?.room_number ?? '',
    gender: room?.gender ?? ('MALE' as Gender),
    variant: room?.variant ?? ('BASIC' as AccommodationVariant),
    total_capacity: room?.total_capacity ?? DEFAULT_BASIC_CAPACITY,
    address: room?.address ?? '',
    status: room?.status ?? ('ACTIVE' as RoomStatus),
    room_count: 1,
    room_number_prefix: '',
    start_number: 101
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));

  const isEdit = Boolean(room);
  const occupied = (room?.current_occupancy || 0) > 0;
  const isPro = form.variant === 'PRO';
  const canBulk = !isEdit && isPro;
  const bulk = canBulk && form.room_count > 1;
  const lastNumber = form.start_number + form.room_count - 1;
  const totalBeds = (canBulk ? form.room_count : 1) * (Number(form.total_capacity) || 0);

  const chooseVariant = (variant: AccommodationVariant) => {
    if (occupied) return;
    setForm((current) => {
      if (variant === current.variant) return current;
      if (variant === 'PRO') return { ...current, variant, total_capacity: isEdit ? current.total_capacity : PRO_CAPACITY };
      const restored = room && (room.variant ?? 'BASIC') === 'BASIC' ? room.total_capacity : DEFAULT_BASIC_CAPACITY;
      return {
        ...current,
        variant,
        room_count: 1,
        total_capacity: !isEdit && current.total_capacity === PRO_CAPACITY ? restored : current.total_capacity
      };
    });
  };

  const validate = (): string => {
    if (!Number.isInteger(form.total_capacity) || form.total_capacity < 1 || form.total_capacity > 500) {
      return 'Beds per room must be between 1 and 500';
    }
    if (room && form.total_capacity < room.current_occupancy) {
      return `Beds per room cannot be less than current occupancy (${room.current_occupancy})`;
    }
    if (bulk) {
      if (!Number.isInteger(form.room_count) || form.room_count < 2 || form.room_count > MAX_ROOMS) {
        return `Total rooms must be between 1 and ${MAX_ROOMS}`;
      }
      if (!Number.isInteger(form.start_number) || form.start_number < 0) {
        return 'Starting number must be 0 or more';
      }
      return '';
    }
    return form.room_number.trim() ? '' : 'Room number is required';
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      toast.error(problem);
      return;
    }
    setSubmitting(true);
    setError('');
    const id = toast.loading(isEdit ? 'Updating room...' : bulk ? `Creating ${form.room_count} rooms...` : 'Creating new room...');
    try {
      const common = {
        gender: form.gender,
        variant: form.variant,
        total_capacity: Number(form.total_capacity),
        address: form.address.trim(),
        status: form.status
      };
      if (room) {
        await updateRoom({ room_id: room.id, room_number: form.room_number.trim(), ...common });
        toast.success('Room updated successfully', { id });
      } else {
        const result = await createRoom(
          bulk
            ? { ...common, room_count: form.room_count, room_number_prefix: form.room_number_prefix, start_number: form.start_number }
            : { ...common, room_number: form.room_number.trim() }
        );
        if (result.failed_room_numbers?.length) toast.error(result.message, { id, duration: 8000 });
        else toast.success(result.message || 'Room created successfully', { id });
      }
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

  const handleDelete = async () => {
    if (!room || occupied || deleting || submitting) return;
    if (!window.confirm(`Delete room "${room.room_number}"? This cannot be undone.`)) return;
    setDeleting(true);
    setError('');
    const id = toast.loading('Deleting room...');
    try {
      const res = await deleteRoom(room.id);
      toast.success(res.message || 'Room deleted', { id });
      onClose();
      onDone();
    } catch (err) {
      const message = errorMessage(err, 'Failed to delete room');
      setError(message);
      toast.error(message, { id });
    } finally {
      setDeleting(false);
    }
  };

  const input = inputCls(isDarkMode);
  const numberValue = (value: string) => (value === '' ? 0 : Math.floor(Number(value)));

  return (
    <ModalShell isDarkMode={isDarkMode}>
      <h3 className="text-xl font-black mb-1">{isEdit ? 'Edit Room' : 'Add New Room'}</h3>
      <p className="text-xs text-gray-500 mb-4">
        Active rooms define available Basic &amp; Pro capacity by gender for requests and allotment.
      </p>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Room Type (Variant)</label>
          <div className="grid grid-cols-2 gap-2">
            {ACCOMMODATION_VARIANTS.map((variant) => (
              <button
                key={variant}
                type="button"
                disabled={occupied}
                onClick={() => chooseVariant(variant)}
                aria-pressed={form.variant === variant}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  occupied ? 'opacity-60 cursor-not-allowed' : ''
                } ${
                  form.variant === variant
                    ? 'border-teal-500 bg-teal-500/10'
                    : isDarkMode
                    ? 'border-gray-700 bg-gray-900 hover:border-gray-600'
                    : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                }`}
              >
                <span className={`block text-sm font-bold ${form.variant === variant ? 'text-teal-600 dark:text-teal-400' : ''}`}>
                  {variant === 'PRO' ? 'Pro (Premium)' : ACCOMMODATION_LABELS[variant]}
                </span>
                <span className="block text-[11px] text-gray-500">{ACCOMMODATION_HINTS[variant]}</span>
              </button>
            ))}
          </div>
        </div>

        {canBulk && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls} htmlFor="room-beds">Beds per room</label>
              <input id="room-beds" type="number" required min={1} max={500} value={form.total_capacity} onChange={(e) => set('total_capacity', numberValue(e.target.value))} className={input} />
              {form.total_capacity !== PRO_CAPACITY && <p className="text-[11px] text-amber-500 mt-1">Pro rooms normally have 2 beds.</p>}
            </div>
            <div>
              <label className={labelCls} htmlFor="room-count">Total rooms</label>
              <input id="room-count" type="number" required min={1} max={MAX_ROOMS} value={form.room_count} onChange={(e) => set('room_count', Math.min(MAX_ROOMS, numberValue(e.target.value)))} className={input} />
            </div>
          </div>
        )}

        {bulk ? (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls} htmlFor="room-prefix">Room number prefix</label>
              <input id="room-prefix" type="text" value={form.room_number_prefix} onChange={(e) => set('room_number_prefix', e.target.value)} placeholder="e.g. B-" className={input} />
            </div>
            <div>
              <label className={labelCls} htmlFor="room-start">Starting number</label>
              <input id="room-start" type="number" required min={0} value={form.start_number} onChange={(e) => set('start_number', numberValue(e.target.value))} className={input} />
            </div>
          </div>
        ) : (
          <div>
            <label className={labelCls} htmlFor="room-number">Room Number / Name</label>
            <input id="room-number" type="text" required value={form.room_number} onChange={(e) => set('room_number', e.target.value)} placeholder="e.g. Block-B Room 204" className={input} />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls} htmlFor="room-gender">Gender</label>
            <select
              id="room-gender"
              disabled={occupied}
              value={form.gender}
              onChange={(e) => set('gender', e.target.value as Gender)}
              className={`${input} ${occupied ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <option value="MALE">MALE</option>
              <option value="FEMALE">FEMALE</option>
            </select>
          </div>
          {!canBulk && (
            <div>
              <label className={labelCls} htmlFor="room-capacity">Beds per room</label>
              <input
                id="room-capacity"
                type="number"
                required
                min={room?.current_occupancy || 1}
                max={500}
                value={form.total_capacity}
                onChange={(e) => set('total_capacity', numberValue(e.target.value))}
                className={input}
              />
              {isPro && form.total_capacity !== PRO_CAPACITY && <p className="text-[11px] text-amber-500 mt-1">Pro rooms normally have 2 beds.</p>}
            </div>
          )}
        </div>

        {canBulk && (
          <div className={`flex items-start gap-2 p-3 rounded-xl border text-xs font-medium ${isDarkMode ? 'border-teal-500/30 bg-teal-500/10 text-teal-300' : 'border-teal-200 bg-teal-50 text-teal-700'}`}>
            <FiLayers size={14} className="mt-0.5 shrink-0" />
            {bulk
              ? `Creates ${form.room_count} Pro rooms: ${form.room_number_prefix}${form.start_number} … ${form.room_number_prefix}${lastNumber} · ${totalBeds} ${form.gender.toLowerCase()} beds`
              : `Creates 1 Pro room with ${totalBeds} bed${totalBeds === 1 ? '' : 's'}. Set total rooms above 1 to add a whole block at once.`}
          </div>
        )}

        {occupied && (
          <p className="flex items-start gap-2 text-xs font-medium text-amber-500">
            <FiAlertTriangle size={13} className="mt-0.5 shrink-0" />
            {room?.current_occupancy} bed(s) currently occupied. Variant, gender, and deletion are locked while occupied.
          </p>
        )}

        <div>
          <label className={labelCls} htmlFor="room-address">Hostel / Location Address</label>
          <input id="room-address" type="text" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="e.g. Aryabhatta Hostel, 2nd Floor" className={input} />
        </div>

        <div>
          <label className={labelCls} htmlFor="room-status">Status</label>
          <select id="room-status" value={form.status} onChange={(e) => set('status', e.target.value as RoomStatus)} className={input}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        {error && <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs font-semibold">{error}</div>}

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
          {isEdit ? (
            <button
              type="button"
              disabled={occupied || deleting || submitting}
              onClick={handleDelete}
              title={occupied ? 'Unallot occupants before deleting' : 'Delete empty room'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <FiTrash2 size={14} /> {deleting ? 'Deleting...' : 'Delete Room'}
            </button>
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-bold bg-gray-100 dark:bg-gray-700 hover:bg-gray-200">
              Cancel
            </button>
            <button type="submit" disabled={submitting || deleting} className="px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-md transition-all disabled:opacity-60 bg-teal-600 hover:bg-teal-700">
              {submitting ? 'Saving...' : bulk ? `Create ${form.room_count} Rooms` : isEdit ? 'Update Room' : 'Save Room'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
