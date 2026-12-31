'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { FiTrash2 } from 'react-icons/fi';
import { createRoom, deleteRoom, updateRoom } from '@/lib/accommodationService';
import { errorText, plural } from '@/lib/format';
import type { Room } from '@/types/accommodation';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { useConfirm } from '@/components/ui/useConfirm';
import { button, control, primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

const MAX_ROOMS = 200;
const input = `${control} w-full`;

/** Adds one room or a whole row of rooms, or edits `room`. */
export default function RoomFormModal({ room, onClose, onDone }: { room: Room | null; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({
    room_number: room?.room_number ?? '', gender: room?.gender ?? 'MALE', beds: String(room?.total_capacity ?? 4), address: room?.address ?? '',
    status: room?.status ?? 'ACTIVE', count: '1', prefix: '', start: '101',
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [confirm, confirmDialog] = useConfirm();
  const set = (name: keyof typeof form) => ({ value: form[name], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: event.target.value }) });
  const taken = room?.current_occupancy || 0;
  const rooms = Number(form.count) || 0;
  const many = !room && rooms > 1;
  const start = Number(form.start) || 0;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    const common = { gender: form.gender as Room['gender'], total_capacity: Number(form.beds), address: form.address.trim(), status: form.status as Room['status'] };
    try {
      if (room) {
        await updateRoom({ room_id: room.id, room_number: form.room_number.trim(), ...common });
        toast.success('Room saved.');
      } else {
        const result = await createRoom(many ? { ...common, room_count: rooms, room_number_prefix: form.prefix, start_number: start } : { ...common, room_number: form.room_number.trim() });
        if (result.failed_room_numbers?.length) toast.error(result.message, { duration: 8000 });
        else toast.success(result.message || 'Room added.');
      }
      onDone();
    } catch (err) {
      setProblem(errorText(err, 'The room could not be saved.'));
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!room || !(await confirm({ title: 'Delete this room?', body: <>Room <span className="font-medium text-ink">{room.room_number}</span> is removed. This cannot be undone.</>, action: 'Delete' }))) return;
    setBusy(true);
    try {
      toast.success((await deleteRoom(room.id)).message || 'Room deleted.');
      onDone();
    } catch (err) {
      setProblem(errorText(err, 'The room could not be deleted.'));
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog
        title={room ? `Room ${room.room_number}` : 'Add rooms'}
        onClose={onClose}
        busy={busy}
        footer={
          <>
            {room && <button type="button" onClick={() => void remove()} disabled={busy || taken > 0} className={`${button} mr-auto text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10`}><FiTrash2 size={15} /> Delete</button>}
            <button type="button" className={secondary} onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" form="room-form" className={primary} disabled={busy}>{busy ? 'Saving' : many ? `Add ${rooms} rooms` : room ? 'Save' : 'Add room'}</button>
          </>
        }
      >
        <form id="room-form" onSubmit={save} className="grid grid-cols-2 gap-4">
          {problem && <p role="alert" className="col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">{problem}</p>}
          <Field title="Beds in a room" needed><input type="number" required min={Math.max(1, taken)} max={500} step={1} {...set('beds')} className={input} /></Field>
          {!room && <Field title="How many rooms" needed><input type="number" required min={1} max={MAX_ROOMS} step={1} {...set('count')} className={input} /></Field>}
          {many ? (
            <>
              <Field title="Letters before the number"><input {...set('prefix')} placeholder="B-" className={input} /></Field>
              <Field title="First number" needed><input type="number" required min={0} step={1} {...set('start')} className={input} /></Field>
            </>
          ) : <Field title="Room number" needed className={room ? '' : 'col-span-2'}><input required {...set('room_number')} placeholder="B-204" className={input} /></Field>}
          <Field title="For"><Select disabled={taken > 0} {...set('gender')} className="w-full"><option value="MALE">Male</option><option value="FEMALE">Female</option></Select></Field>
          <Field title="Status"><Select {...set('status')} className="w-full"><option value="ACTIVE">Open</option><option value="INACTIVE">Closed</option></Select></Field>
          <Field title="Hostel and floor" className="col-span-2"><input {...set('address')} placeholder="Aryabhatta Hostel, 2nd floor" className={input} /></Field>
          {many && <p className="col-span-2 text-sm text-ink-2">Adds {form.prefix}{start} to {form.prefix}{start + rooms - 1}, {plural(rooms * (Number(form.beds) || 0), 'bed')} in total.</p>}
          {taken > 0 && <p className="col-span-2 text-sm text-ink-2">{plural(taken, 'person lives', 'people live')} here, so the gender cannot change and the room cannot be deleted.</p>}
        </form>
      </Dialog>
      {confirmDialog}
    </>
  );
}
