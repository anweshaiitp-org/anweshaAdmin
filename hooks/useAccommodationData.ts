import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  fetchAccommodationRequests,
  fetchAccommodationStats,
  fetchRooms,
  fetchAccommodationConfig
} from '@/lib/accommodationService';
import type {
  FestAccommodationRequest,
  AccommodationRequestCounts,
  Room,
  AccommodationConfig,
  AccommodationStats
} from '@/types/accommodation';

export function useAccommodationData(enabled: boolean) {
  const [stats, setStats] = useState<AccommodationStats | null>(null);
  const [requests, setRequests] = useState<FestAccommodationRequest[]>([]);
  const [counts, setCounts] = useState<AccommodationRequestCounts>({
    total: 0,
    unallotted: 0,
    allotted: 0,
    notified: 0,
    basic: 0,
    pro: 0
  });
  const [rooms, setRooms] = useState<Room[]>([]);
  const [config, setConfig] = useState<AccommodationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [statsRes, reqRes, roomsRes, configRes] = await Promise.all([
        fetchAccommodationStats().catch(() => null),
        fetchAccommodationRequests({ allotted: 'all' }).catch(() => null),
        fetchRooms().catch(() => null),
        fetchAccommodationConfig().catch(() => null)
      ]);
      if (statsRes?.stats) setStats(statsRes.stats);
      if (reqRes?.requests) setRequests(reqRes.requests);
      if (reqRes?.counts) setCounts(reqRes.counts);
      if (roomsRes?.rooms) setRooms(roomsRes.rooms);
      if (configRes?.config) setConfig(configRes.config);
      if (showSpinner) toast.success('Accommodation data refreshed');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load accommodation data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) reload();
  }, [enabled, reload]);

  return {
    stats,
    requests,
    counts,
    rooms,
    config,
    loading,
    refreshing,
    reload
  };
}
