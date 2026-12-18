export type WorkshopMode = 'ONLINE' | 'OFFLINE';
export type WorkshopStatus = 'DRAFT' | 'OPEN' | 'CLOSED';
export type WorkshopRegistrationStatus = 'CONFIRMED' | 'CANCELLED';
export type WorkshopPosterContentType = 'image/png' | 'image/jpeg' | 'image/webp';

export interface WorkshopStats {
  online: number;
  offline: number;
  total: number;
  revenue: number;
}

export interface AdminWorkshop {
  workshop_id: string;
  title: string;
  summary: string;
  description: string;
  start_date: string;
  end_date: string;
  duration_label: string;
  venue: string;
  modes: WorkshopMode[];
  online_fee: number;
  offline_fee: number;
  status: WorkshopStatus;
  sort_order: number;
  poster_key: string | null;
  poster_url: string | null;
  meeting_link: string | null;
  meeting_live: boolean;
  payment_link: string | null;
  created_at: string;
  updated_at: string;
  stats: WorkshopStats;
}

export interface WorkshopCreatePayload {
  title: string;
  summary?: string;
  description?: string;
  start_date: string;
  end_date: string;
  duration_label?: string;
  venue?: string;
  modes: WorkshopMode[];
  online_fee?: number;
  offline_fee?: number;
  status?: WorkshopStatus;
  sort_order?: number;
  poster_key?: string;
  payment_link?: string;
}

export interface WorkshopUpdatePayload extends Partial<Omit<WorkshopCreatePayload, 'poster_key' | 'payment_link'>> {
  poster_key?: string | null;
  payment_link?: string | null;
  meeting_link?: string | null;
  meeting_live?: boolean;
}

export interface WorkshopPosterUploadTicket {
  upload_url: string;
  file_key: string;
  expires_in: number;
}

export interface WorkshopRegistration {
  workshop_id: string;
  user_id: string;
  anwesha_id: string;
  order_id: string;
  mode: WorkshopMode;
  amount: number;
  status: WorkshopRegistrationStatus;
  registered_at: string;
  full_name: string;
  email_id: string;
  phone_number: string;
  whatsapp_number: string;
  college_name: string;
  course: string;
  year_of_study: string;
}

export interface WorkshopRegistrationsResult {
  workshop: AdminWorkshop;
  registrations: WorkshopRegistration[];
}
