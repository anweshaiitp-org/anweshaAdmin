'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { autoAllotRooms } from '@/lib/accommodationService';
import { errorText, plural } from '@/lib/format';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import type { BedGender } from '@/types/fest';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import { primary, secondary } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

const GENDERS: BedGender[] = ['MALE', 'FEMALE'];

export default function AutoAllotModal({ requests, rooms, onClose, onDone }: { requests: FestAccommodationRequest[]; rooms: Room[]; onClose: () => void; onDone: () => void }) {
  const [gender, setGender] = useState<'ALL' | BedGender>('ALL');
  const [running, setRunning] = useState(false);
  const plan = GENDERS.filter((item) => gender === 'ALL' || gender === item).map((item) => ({
    gender: item,
    waiting: requests.filter((request) => !request.allotted && request.gender === item).length,
    free: rooms.filter((room) => room.status === 'ACTIVE' && room.gender === item).reduce((sum, room) => sum + Math.max(0, room.total_capacity - room.current_occupancy), 0),
  }));
  const total = plan.reduce((sum, item) => sum + Math.min(item.waiting, item.free), 0);

  const run = async () => {
    setRunning(true);
    try {
      const res = await autoAllotRooms({ gender: gender === 'ALL' ? undefined : gender });
      toast.success(res.message || `${plural(res.allotted_count, 'room')} given.`);
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'The rooms could not be given.'));
      setRunning(false);
    }
  };

  return (
    <Dialog
      title="Give rooms automatically"
      description="Fills open rooms with the people who wait, by gender. Room numbers are not emailed."
      onClose={onClose}
      busy={running}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={running}>Cancel</button>
          <button type="button" className={primary} onClick={() => void run()} disabled={running || total === 0}>{running ? 'Working' : total === 0 ? 'Nothing to give' : `Give ${plural(total, 'bed')}`}</button>
        </>
      }
    >
      <div className="space-y-4">
        <Field title="For">
          <Select value={gender} onChange={(event) => setGender(event.target.value as typeof gender)} className="w-full"><option value="ALL">Everyone</option><option value="MALE">Male</option><option value="FEMALE">Female</option></Select>
        </Field>
        <ul className="divide-y divide-line rounded-lg border border-line">
          {plan.map((item) => (
            <li key={item.gender} className="flex justify-between px-3.5 py-2.5 text-sm">
              <span className="font-medium">{words(item.gender)}</span>
              <span className="tabular-nums text-ink-2">{item.waiting} waiting, <span className={item.free < item.waiting ? 'font-medium text-rose-600 dark:text-rose-400' : ''}>{plural(item.free, 'bed')} free</span></span>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
