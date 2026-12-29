import { useCallback, useEffect, useState } from 'react';
import { useAccess } from '@/context/AccessContext';
import { fetchAccommodationConfig, fetchAccommodationRequests, fetchAccommodationStats, fetchRooms } from '@/lib/accommodationService';
import { errorText } from '@/lib/format';
import type { AccommodationConfig, AccommodationStats, FestAccommodationRequest, Room } from '@/types/accommodation';

interface Data { stats?: AccommodationStats; requests?: FestAccommodationRequest[]; rooms?: Room[]; config?: AccommodationConfig }
type Part = keyof Data;

/** Each part loads by itself: one that fails, or that this person may not see, does not hide the others. */
export function useAccommodationData() {
  const { can } = useAccess();
  const mayStats = can('accommodation:stats:read');
  const mayRequests = can(['accommodation:requests:read', 'accommodation:queue:read']);
  const mayRooms = can('accommodation:rooms:read');
  const mayConfig = can('accommodation:config:read');
  const [data, setData] = useState<Data>({});
  const [errors, setErrors] = useState<Partial<Record<Part, string>>>({});
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const load = async (part: Part, allowed: boolean, ask: () => Promise<Data>) => {
      if (!allowed) return;
      try {
        const value = await ask();
        setData((previous) => ({ ...previous, ...value }));
        setErrors((previous) => ({ ...previous, [part]: undefined }));
      } catch (err) {
        setErrors((previous) => ({ ...previous, [part]: errorText(err, 'This part could not be loaded.') }));
      }
    };
    await Promise.all([
      load('stats', mayStats, async () => ({ stats: (await fetchAccommodationStats()).stats })),
      load('requests', mayRequests, async () => ({ requests: (await fetchAccommodationRequests({ allotted: 'all' })).requests || [] })),
      load('rooms', mayRooms, async () => ({ rooms: (await fetchRooms()).rooms || [] })),
      load('config', mayConfig, async () => ({ config: (await fetchAccommodationConfig()).config })),
    ]);
    setLoading(false);
  }, [mayStats, mayRequests, mayRooms, mayConfig]);
  useEffect(() => { void reload(); }, [reload]);

  return { data, errors, loading, reload, may: { stats: mayStats, requests: mayRequests, rooms: mayRooms } };
}
