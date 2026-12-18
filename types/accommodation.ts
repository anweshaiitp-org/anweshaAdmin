import type { AccommodationVariant, BedGender, EntitlementStatus, OrderChannel } from '@/types/fest';

export interface Room {
  id: string;
  room_number: string;
  gender: BedGender;
  variant?: AccommodationVariant;
  total_capacity: number;
  current_occupancy: number;
  status: 'ACTIVE' | 'INACTIVE';
  address: string;
  created_at?: string;
  updated_at?: string;
}

export interface FestAccommodationRequest {
  user_id: string;
  anwesha_id: string;
  full_name: string;
  email_id: string;
  phone_number?: string;
  college_name?: string;
  gender?: BedGender;
  accommodation_variant: AccommodationVariant;
  accommodation_status: EntitlementStatus;
  source: OrderChannel;
  form_id?: string | null;
  order_id?: string | null;
  allotted: boolean;
  room_id?: string | null;
  room_number?: string | null;
  room_address?: string | null;
  room_allotted_at?: string | null;
  room_allotted_by?: string | null;
  room_notified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AccommodationRequestCounts {
  total: number;
  unallotted: number;
  allotted: number;
  notified: number;
  basic: number;
  pro: number;
}

export interface AccommodationBreakdownItem {
  variant: AccommodationVariant;
  gender: BedGender;
  rooms: number;
  capacity: number;
  allotted: number;
  unallotted_requests: number;
  pending_checkout: number;
  occupied: number;
  available: number;
  notified_count: number;
}

export interface AccommodationConfig {
  id: string;
  is_requests_open: boolean;
  payment_deadline_hours: number;
  global_male_capacity: number;
  global_female_capacity: number;
  cost_per_day?: number;
  updated_at?: string;
  updated_by?: string;
}

export interface AccommodationStats {
  rooms: {
    total_rooms: number;
    active_rooms: number;
    total_capacity: number;
    current_occupancy: number;
    available_capacity: number;
    physical_free?: number;
    male: {
      capacity: number;
      occupancy: number;
      available: number;
    };
    female: {
      capacity: number;
      occupancy: number;
      available: number;
    };
  };
  breakdown?: AccommodationBreakdownItem[];
  requests: {
    total_requests: number;
    unallotted_count?: number;
    allotted_count?: number;
    notified_count?: number;
    unnotified_count?: number;
    by_status: Record<string, number>;
    total_revenue_collected: number;
  };
  config: {
    is_requests_open: boolean;
    payment_deadline_hours: number;
    cost_per_day: number;
  };
}

export interface AllotRoomPayload {
  user_id: string;
  room_id: string;
}

export interface UnallotRoomPayload {
  user_id: string;
}

export interface AutoAllotPayload {
  variant?: AccommodationVariant;
  gender?: BedGender;
}

export interface AutoAllotResult {
  success: boolean;
  message: string;
  allotted_count: number;
  skipped_count: number;
  breakdown: Array<{
    variant: AccommodationVariant;
    gender: BedGender;
    requested: number;
    allotted: number;
    skipped: number;
  }>;
}

export interface BroadcastAllottedPayload {
  only_unnotified?: boolean;
  custom_note?: string;
}

export interface BroadcastAllottedResult {
  success: boolean;
  message: string;
  sent_count: number;
  failed_count: number;
  total_allotted: number;
}

export interface CreateRoomPayload {
  room_number?: string;
  room_count?: number;
  room_number_prefix?: string;
  start_number?: number;
  gender: 'MALE' | 'FEMALE';
  variant: AccommodationVariant;
  total_capacity: number;
  address: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface CreateRoomResult {
  message: string;
  room: Room;
  rooms: Room[];
  created_count: number;
  failed_room_numbers: string[];
}

export interface UpdateRoomPayload {
  room_id: string;
  room_number?: string;
  gender?: 'MALE' | 'FEMALE';
  variant?: AccommodationVariant;
  total_capacity?: number;
  address?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}
