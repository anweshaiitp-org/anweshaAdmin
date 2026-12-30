'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import { toast } from 'sonner';
import { useAccess } from '@/context/AccessContext';
import { allotRoom, fetchAccommodationRequests, fetchRooms, unallotRoom } from '@/lib/accommodationService';
import { errorText, plural } from '@/lib/format';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import { Status, words } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import Field from '@/components/ui/Field';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';
import { ErrorState } from '@/components/ui/States';
import { useConfirm } from '@/components/ui/useConfirm';
import { primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

export default function UserAccommodationSection({ userId, anweshaId }: { userId: string; anweshaId?: string }) {
  const { can } = useAccess();
  const canAllot = can(['accommodation:allot', 'accommodation:allot:manual']) && can('accommodation:rooms:read');
  const [record, setRecord] = useState<FestAccommodationRequest | null | undefined>();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    setError('');
    try {
      const [requests, list] = await Promise.all([fetchAccommodationRequests({ search: anweshaId || userId }), canAllot ? fetchRooms() : { rooms: [] }]);
      const own = (requests.requests || []).find((item) => item.user_id === userId || (anweshaId && item.anwesha_id === anweshaId)) || null;
      setRecord(own);
      setRoomId(own?.room_id || '');
      setRooms(list.rooms || []);
    } catch (err) {
      setError(errorText(err, 'The stay could not be loaded.'));
    }
  }, [userId, anweshaId, canAllot]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const change = async (action: () => Promise<{ message: string }>, fallback: string) => {
    setBusy(true);
    try {
      toast.success((await action()).message || 'Saved.');
      await load();
    } catch (err) {
      toast.error(errorText(err, fallback));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!record) return;
    if (await confirm({ title: 'Take the room back?', body: <>Room <span className="font-medium text-ink">{record.room_number}</span> is freed. The person keeps their paid stay and waits for another room.</>, action: 'Take back' })) {
      await change(() => unallotRoom({ user_id: record.user_id }), 'The room could not be taken back.');
    }
  };
  const fitting = rooms.filter((room) => room.status === 'ACTIVE' && (!record?.gender || room.gender === record.gender)).sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true }));

  return (
    <Section title="Accommodation" action={<IconButton icon={FiRefreshCw} label="Refresh" tone="plain" onClick={() => void load()} />}>
      {error ? <ErrorState message={error} onRetry={() => void load()} compact />
        : record === undefined ? <div className="skeleton h-16" />
        : record === null ? <p className="py-2 text-center text-sm text-ink-3">No stay booked.</p>
        : (
          <div className="space-y-5">
            <Details items={[
              { label: 'Booking', value: <Status value={record.accommodation_status} /> },
              { label: 'Room', value: record.allotted ? [record.room_number, record.room_address].filter(Boolean).join(', ') : 'Not given yet' },
              { label: 'Gender', value: words(record.gender) },
            ]} />
            {canAllot && (
              <div className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                <Field title={record.allotted ? 'Change room' : 'Give a room'} needed className="min-w-56 flex-1">
                  <Select value={roomId} onChange={(event) => setRoomId(event.target.value)} className="w-full">
                    <option value="">Choose a room</option>
                    {fitting.map((room) => {
                      const free = Math.max(0, room.total_capacity - room.current_occupancy);
                      return <option key={room.id} value={room.id} disabled={free === 0 && room.id !== record.room_id}>{room.room_number}, {room.address || 'campus'} ({room.id === record.room_id ? 'present room' : `${plural(free, 'bed')} free`})</option>;
                    })}
                  </Select>
                </Field>
                {record.allotted && <button type="button" className={secondary} onClick={() => void remove()} disabled={busy}>Take back</button>}
                <button type="button" className={primary} disabled={busy || !roomId || roomId === record.room_id} onClick={() => void change(() => allotRoom({ user_id: record.user_id, room_id: roomId }), 'The room could not be given.')}>{record.allotted ? 'Change' : 'Give room'}</button>
              </div>
            )}
          </div>
        )}
      {confirmDialog}
    </Section>
  );
}
