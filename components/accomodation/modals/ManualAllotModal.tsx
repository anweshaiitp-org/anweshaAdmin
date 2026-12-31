'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { allotRoom } from '@/lib/accommodationService';
import { errorText, plural } from '@/lib/format';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

export default function ManualAllotModal({ request, rooms, onClose, onDone }: { request: FestAccommodationRequest; rooms: Room[]; onClose: () => void; onDone: () => void }) {
  const [roomId, setRoomId] = useState(request.room_id || '');
  const [saving, setSaving] = useState(false);
  const fitting = rooms.filter((room) => room.status === 'ACTIVE' && (!request.gender || room.gender === request.gender)).sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await allotRoom({ user_id: request.user_id, room_id: roomId });
      toast.success(res.message || 'Room given.');
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'The room could not be given.'));
      setSaving(false);
    }
  };

  return (
    <Dialog
      title={request.allotted ? 'Change room' : 'Give a room'}
      description={`${request.full_name}, ${words(request.gender).toLowerCase() || 'gender not given'}${request.college_name ? `, ${request.college_name}` : ''}`}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="give-room" className={primary} disabled={saving || !roomId || roomId === request.room_id}>{saving ? 'Saving' : request.allotted ? 'Change' : 'Give room'}</button>
        </>
      }
    >
      <form id="give-room" onSubmit={save}>
        <Field title="Room" needed error={fitting.length === 0 ? 'There is no open room for this gender. Add or open one first.' : undefined} hint="Room numbers are not emailed. The help desk tells people.">
          <Select value={roomId} onChange={(event) => setRoomId(event.target.value)} className="w-full">
            <option value="">Choose a room</option>
            {fitting.map((room) => {
              const free = Math.max(0, room.total_capacity - room.current_occupancy);
              const present = room.id === request.room_id;
              return <option key={room.id} value={room.id} disabled={free === 0 && !present}>{room.room_number}, {room.address || 'campus'} ({present ? 'present room' : `${plural(free, 'bed')} free`})</option>;
            })}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}
