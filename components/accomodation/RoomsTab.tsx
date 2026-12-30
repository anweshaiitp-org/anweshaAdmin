'use client';

import React from 'react';
import { FiEdit2, FiPlus } from 'react-icons/fi';
import type { Room } from '@/types/accommodation';
import { usePaged } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import { Status, words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import { EmptyState } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';
import { useStayFilter } from './people';

export default function RoomsTab({ rooms, onCreate, onEdit }: { rooms: Room[]; onCreate?: () => void; onEdit?: (room: Room) => void }) {
  const { fits, filters, size, key } = useStayFilter();
  const shown = rooms.filter((room) => fits(room.gender, room.room_number, room.address)).sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true }));
  const list = usePaged(shown, size, { key, name: 'rooms' });
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {filters('Room or hostel')}
        <span className="flex items-center gap-3 text-sm text-ink-2 sm:ml-auto"><span className="mr-auto">{shown.length} of {rooms.length}</span>{onCreate && <IconButton icon={FiPlus} label="Add rooms" onClick={onCreate} />}</span>
      </div>
      <div className={`${card} overflow-hidden`}>
        {shown.length === 0 ? <EmptyState title={rooms.length === 0 ? 'No rooms yet' : 'No room matches'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Room</th><th className={th}>For</th><th className={th}>Beds taken</th><th className={th}>Free</th><th className={th}>Status</th>{onEdit && <th className={th}><span className="sr-only">Actions</span></th>}</tr></thead>
              <tbody className={rows}>
                {list.shown.map((room) => {
                  const free = Math.max(0, room.total_capacity - room.current_occupancy);
                  return (
                    <tr key={room.id} className="hover:bg-surface-2/60">
                      <td className={td}><span className="font-semibold">{room.room_number}</span><span className="block text-xs text-ink-3">{room.address}</span></td>
                      <td className={td}>{words(room.gender)}</td>
                      <td className={td}>
                        <span className="flex items-center gap-3 tabular-nums">
                          {room.current_occupancy} of {room.total_capacity}
                          <span aria-hidden className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-surface-2 sm:block"><span className={`motion-grow block h-full rounded-full ${free === 0 ? 'bg-rose-500' : 'bg-accent'}`} style={{ width: `${room.total_capacity ? Math.min(100, (room.current_occupancy / room.total_capacity) * 100) : 0}%` }} /></span>
                        </span>
                      </td>
                      <td className={td}>{free === 0 ? 'Full' : free}</td>
                      <td className={td}><Status value={room.status} /></td>
                      {onEdit && <td className={`${td} text-right`}><IconButton icon={FiEdit2} label="Edit room" tone="plain" onClick={() => onEdit(room)} /></td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager {...list.pager} />
    </div>
  );
}
