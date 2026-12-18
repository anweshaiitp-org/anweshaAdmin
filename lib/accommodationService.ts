import type {
  FestAccommodationRequest,
  AccommodationRequestCounts,
  Room,
  AccommodationConfig,
  AccommodationStats,
  AllotRoomPayload,
  UnallotRoomPayload,
  AutoAllotPayload,
  AutoAllotResult,
  BroadcastAllottedPayload,
  BroadcastAllottedResult,
  CreateRoomPayload,
  CreateRoomResult,
  UpdateRoomPayload
} from '@/types/accommodation';

const BASE = '/api/admin/accommodation';

const getAuthHeaders = () => ({
  'Content-Type': 'application/json'
});

export async function fetchAccommodationRequests(params?: {
  allotted?: 'true' | 'false' | 'all';
  variant?: string;
  gender?: string;
  search?: string;
}): Promise<{
  requests: FestAccommodationRequest[];
  count: number;
  counts: AccommodationRequestCounts;
}> {
  const sp = new URLSearchParams();
  if (params?.allotted) sp.set('allotted', params.allotted);
  if (params?.variant && params.variant !== 'ALL') sp.set('variant', params.variant);
  if (params?.gender && params.gender !== 'ALL') sp.set('gender', params.gender);
  if (params?.search) sp.set('search', params.search);

  const qs = sp.toString();
  const res = await fetch(`${BASE}/requests${qs ? `?${qs}` : ''}`, {
    cache: 'no-store',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to fetch accommodation requests');
  }
  return data;
}

export async function fetchAccommodationStats(): Promise<{ stats: AccommodationStats }> {
  const res = await fetch(`${BASE}/stats`, {
    cache: 'no-store',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to fetch accommodation stats');
  }
  return data;
}

export async function fetchRooms(): Promise<{ rooms: Room[]; count: number }> {
  const res = await fetch(`${BASE}/rooms`, {
    cache: 'no-store',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to fetch rooms');
  }
  return data;
}

export async function createRoom(payload: CreateRoomPayload): Promise<CreateRoomResult> {
  const res = await fetch(`${BASE}/rooms`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to create room');
  }
  return data;
}

export async function updateRoom(payload: UpdateRoomPayload): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/rooms`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to update room');
  }
  return data;
}

export async function deleteRoom(roomId: string): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/rooms?room_id=${encodeURIComponent(roomId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to delete room');
  }
  return data;
}

export async function allotRoom(
  payload: AllotRoomPayload
): Promise<{ message: string; room_id: string; room_number: string; room_address?: string }> {
  const res = await fetch(`${BASE}/allot`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to allot room');
  }
  return data;
}

export async function unallotRoom(payload: UnallotRoomPayload): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/unallot`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to unallot room');
  }
  return data;
}

export async function autoAllotRooms(payload: AutoAllotPayload = {}): Promise<AutoAllotResult> {
  const res = await fetch(`${BASE}/auto-allot`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to auto-allot rooms');
  }
  return data;
}

export async function broadcastAllottedUsers(
  payload: BroadcastAllottedPayload = {}
): Promise<BroadcastAllottedResult> {
  const res = await fetch(`${BASE}/broadcast`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to broadcast room allotments');
  }
  return data;
}

export async function fetchAccommodationConfig(): Promise<{ config: AccommodationConfig }> {
  const res = await fetch(`${BASE}/config`, {
    cache: 'no-store',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to fetch accommodation config');
  }
  return data;
}

export async function updateAccommodationConfig(
  config: Partial<AccommodationConfig>
): Promise<{ config: AccommodationConfig; message: string }> {
  const res = await fetch(`${BASE}/config`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(config)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to update accommodation config');
  }
  return data;
}
