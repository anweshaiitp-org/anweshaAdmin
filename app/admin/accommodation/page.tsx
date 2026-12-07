'use client';

import React, { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import { unallotRoom } from '@/lib/accommodationService';
import { useAccommodationData } from '@/hooks/useAccommodationData';
import AccommodationHeader from '@/components/accomodation/AccommodationHeader';
import AccommodationTabs, { type TabId } from '@/components/accomodation/AccommodationTabs';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ACCOMMODATION_ADMIN'];

const Spinner = () => (
  <div className="flex items-center justify-center min-h-[40vh]">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-teal-600" />
  </div>
);

const OverviewTab = dynamic(() => import('@/components/accomodation/OverviewTab'), { loading: Spinner });
const RequestsTab = dynamic(() => import('@/components/accomodation/RequestsTab'), { loading: Spinner });
const AllottedTab = dynamic(() => import('@/components/accomodation/AllottedTab'), { loading: Spinner });
const RoomsTab = dynamic(() => import('@/components/accomodation/RoomsTab'), { loading: Spinner });

const ManualAllotModal = dynamic(() => import('@/components/accomodation/modals/ManualAllotModal'));
const AutoAllotModal = dynamic(() => import('@/components/accomodation/modals/AutoAllotModal'));
const BroadcastAllottedModal = dynamic(() => import('@/components/accomodation/modals/BroadcastAllottedModal'));
const RoomFormModal = dynamic(() => import('@/components/accomodation/modals/RoomFormModal'));
const ConfigModal = dynamic(() => import('@/components/accomodation/modals/ConfigModal'));
const FestBedAvailability = dynamic(() => import('@/components/accomodation/FestBedAvailability'), { loading: Spinner });

export default function AccommodationAdminPage() {
  const { user, isDarkMode, isLoading: authLoading } = useAuth();
  const hasAccess = !!user && ALLOWED_ROLES.includes(user.role || '');

  const {
    stats,
    requests,
    rooms,
    config,
    loading,
    refreshing,
    reload
  } = useAccommodationData(hasAccess);

  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const [manualAllotTarget, setManualAllotTarget] = useState<FestAccommodationRequest | null>(null);
  const [autoAllotOpen, setAutoAllotOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [roomModal, setRoomModal] = useState<{ open: boolean; room: Room | null }>({ open: false, room: null });
  const [configOpen, setConfigOpen] = useState(false);
  const [bedsVersion, setBedsVersion] = useState(0);

  const allottedCount = useMemo(() => requests.filter((r) => r.allotted).length, [requests]);
  const unallottedCount = useMemo(() => requests.filter((r) => !r.allotted).length, [requests]);

  const refresh = useCallback(() => {
    setBedsVersion((value) => value + 1);
    reload(true);
  }, [reload]);

  const refetch = useCallback(() => {
    setBedsVersion((value) => value + 1);
    reload();
  }, [reload]);

  const openSettings = useCallback(() => setConfigOpen(true), []);
  const openAutoAllot = useCallback(() => setAutoAllotOpen(true), []);
  const openBroadcast = useCallback(() => setBroadcastOpen(true), []);
  const openCreateRoom = useCallback(() => setRoomModal({ open: true, room: null }), []);
  const openEditRoom = useCallback((room: Room) => setRoomModal({ open: true, room }), []);

  const handleUnallot = useCallback(async (req: FestAccommodationRequest) => {
    if (!window.confirm(`Remove room ${req.room_number || ''} allotment from ${req.full_name} (${req.anwesha_id})?`)) return;
    const id = toast.loading('Removing room allotment...');
    try {
      const res = await unallotRoom({ user_id: req.user_id });
      toast.success(res.message || 'Unallotted successfully', { id });
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to unallot room', { id });
    }
  }, [refetch]);

  if (authLoading) return <Spinner />;
  if (!hasAccess) return <Unauthorized />;

  return (
    <div className="w-full space-y-6 pb-12">
      <AccommodationHeader
        refreshing={refreshing}
        onRefresh={refresh}
        onOpenSettings={openSettings}
        onOpenAutoAllot={openAutoAllot}
        onOpenBroadcast={openBroadcast}
        unallottedCount={unallottedCount}
        allottedCount={allottedCount}
      />

      <AccommodationTabs
        active={activeTab}
        onChange={setActiveTab}
        isDarkMode={isDarkMode}
        pendingCount={unallottedCount}
        allottedCount={allottedCount}
        roomsCount={rooms.length}
      />

      {loading ? (
        <Spinner />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <OverviewTab
                stats={stats}
                isDarkMode={isDarkMode}
                onOpenAutoAllot={openAutoAllot}
                onOpenBroadcast={openBroadcast}
              />
              <FestBedAvailability key={bedsVersion} isDarkMode={isDarkMode} />
            </div>
          )}
          {activeTab === 'requests' && (
            <RequestsTab
              requests={requests}
              isDarkMode={isDarkMode}
              onManualAllot={setManualAllotTarget}
              onOpenAutoAllot={openAutoAllot}
            />
          )}
          {activeTab === 'allotted' && (
            <AllottedTab
              requests={requests}
              isDarkMode={isDarkMode}
              onEditAllotment={setManualAllotTarget}
              onUnallot={handleUnallot}
              onOpenBroadcast={openBroadcast}
            />
          )}
          {activeTab === 'rooms' && (
            <RoomsTab
              rooms={rooms}
              isDarkMode={isDarkMode}
              onCreate={openCreateRoom}
              onEdit={openEditRoom}
            />
          )}
        </>
      )}

      {manualAllotTarget && (
        <ManualAllotModal
          request={manualAllotTarget}
          rooms={rooms}
          isDarkMode={isDarkMode}
          onClose={() => setManualAllotTarget(null)}
          onDone={refetch}
        />
      )}
      {autoAllotOpen && (
        <AutoAllotModal
          requests={requests}
          rooms={rooms}
          isDarkMode={isDarkMode}
          onClose={() => setAutoAllotOpen(false)}
          onDone={refetch}
        />
      )}
      {broadcastOpen && (
        <BroadcastAllottedModal
          requests={requests}
          isDarkMode={isDarkMode}
          onClose={() => setBroadcastOpen(false)}
          onDone={refetch}
        />
      )}
      {roomModal.open && (
        <RoomFormModal
          room={roomModal.room}
          isDarkMode={isDarkMode}
          onClose={() => setRoomModal({ open: false, room: null })}
          onDone={refetch}
        />
      )}
      {configOpen && (
        <ConfigModal
          config={config}
          isDarkMode={isDarkMode}
          onClose={() => setConfigOpen(false)}
          onDone={refetch}
        />
      )}
    </div>
  );
}
