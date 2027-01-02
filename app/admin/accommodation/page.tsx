'use client';

import React, { useState } from 'react';
import { FiSettings, FiUsers, FiZap } from 'react-icons/fi';
import { toast } from 'sonner';
import { useAccess } from '@/context/AccessContext';
import { useAccommodationData } from '@/hooks/useAccommodationData';
import { useUrlState } from '@/hooks/useUrlState';
import { unallotRoom } from '@/lib/accommodationService';
import { errorText } from '@/lib/format';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import AllottedTab from '@/components/accomodation/AllottedTab';
import FestBedAvailability from '@/components/accomodation/FestBedAvailability';
import OverviewTab from '@/components/accomodation/OverviewTab';
import RequestsTab from '@/components/accomodation/RequestsTab';
import RoomsTab from '@/components/accomodation/RoomsTab';
import AutoAllotModal from '@/components/accomodation/modals/AutoAllotModal';
import ConfigModal from '@/components/accomodation/modals/ConfigModal';
import ManualAllotModal from '@/components/accomodation/modals/ManualAllotModal';
import RoomFormModal from '@/components/accomodation/modals/RoomFormModal';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import { ErrorState, NoAccess, TableSkeleton } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';
import { useConfirm } from '@/components/ui/useConfirm';

export default function AccommodationPage() {
  const { can } = useAccess();
  const { data, errors, loading, reload, may } = useAccommodationData();
  const [tab, setTab] = useUrlState('tab', 'overview');
  const [person, setPerson] = useState<FestAccommodationRequest | null>(null);
  const [room, setRoom] = useState<Room | 'new' | null>(null);
  const [open, setOpen] = useState<'auto' | 'config' | null>(null);
  const [bedsVersion, setBedsVersion] = useState(0);
  const [confirm, confirmDialog] = useConfirm();

  const requests = data.requests || [];
  const waiting = requests.filter((item) => !item.allotted).length;
  const mayAllot = can(['accommodation:allot', 'accommodation:allot:manual']);
  const mayAuto = can(['accommodation:allot', 'accommodation:allot:auto']);
  const mayRooms = can('accommodation:rooms:write');

  const refresh = () => { setBedsVersion((value) => value + 1); void reload(); };
  const done = () => { setPerson(null); setRoom(null); setOpen(null); refresh(); };
  const takeBack = async (item: FestAccommodationRequest) => {
    if (!(await confirm({ title: 'Take the room back?', body: <><span className="font-medium text-ink">{item.full_name}</span> leaves room {item.room_number} and waits for another one. The paid stay is kept.</>, action: 'Take back' }))) return;
    try {
      toast.success((await unallotRoom({ user_id: item.user_id })).message || 'Room taken back.');
      refresh();
    } catch (err) {
      toast.error(errorText(err, 'The room could not be taken back.'));
    }
  };

  const part = tab === 'rooms' ? 'rooms' : tab === 'requests' || tab === 'allotted' ? 'requests' : 'stats';
  const needed = { rooms: 'accommodation:rooms:read', requests: 'accommodation:requests:read', stats: 'accommodation:stats:read' }[part];
  const body = () => {
    if (!may[part]) return <NoAccess permission={needed} />;
    if (errors[part] && !data[part]) return <ErrorState message={errors[part]} onRetry={refresh} />;
    if (!data[part]) return <TableSkeleton />;
    if (tab === 'rooms') return <RoomsTab rooms={data.rooms || []} onCreate={mayRooms ? () => setRoom('new') : undefined} onEdit={mayRooms ? setRoom : undefined} />;
    if (tab === 'requests') return <RequestsTab requests={requests} onAllot={mayAllot && data.rooms ? setPerson : undefined} />;
    if (tab === 'allotted') return <AllottedTab requests={requests} onEdit={mayAllot && data.rooms ? setPerson : undefined} onTakeBack={mayAllot ? (item) => void takeBack(item) : undefined} />;
    return data.stats && <div className="space-y-5"><OverviewTab stats={data.stats} />{can('fest:read') && <FestBedAvailability key={bedsVersion} />}</div>;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Accommodation"
        onRefresh={refresh}
        refreshing={loading}
        actions={
          <>
            {can('fest:read') && <IconButton icon={FiUsers} label="Whole list" href="/admin/fest/people?tab=accommodation" showLabel />}
            {can('accommodation:config:write') && <IconButton icon={FiSettings} label={data.config ? 'Settings' : errors.config ? 'The settings could not be loaded' : 'Settings are loading'} onClick={() => setOpen('config')} disabled={!data.config} />}
            {mayAuto && <IconButton icon={FiZap} label="Give rooms automatically" tone="primary" onClick={() => setOpen('auto')} disabled={!data.rooms || waiting === 0} showLabel />}
          </>
        }
      />
      <Tabs
        label="Accommodation"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'overview', label: 'Overview' },
          { value: 'requests', label: 'Waiting', count: waiting, alert: true },
          { value: 'allotted', label: 'Have a room', count: requests.length - waiting },
          { value: 'rooms', label: 'Rooms', count: data.rooms?.length },
        ]}
      />
      {body()}

      {person && <ManualAllotModal request={person} rooms={data.rooms || []} onClose={() => setPerson(null)} onDone={done} />}
      {open === 'auto' && <AutoAllotModal requests={requests} rooms={data.rooms || []} onClose={() => setOpen(null)} onDone={done} />}
      {open === 'config' && data.config && <ConfigModal config={data.config} onClose={() => setOpen(null)} onDone={done} />}
      {room && <RoomFormModal room={room === 'new' ? null : room} onClose={() => setRoom(null)} onDone={done} />}
      {confirmDialog}
    </div>
  );
}
