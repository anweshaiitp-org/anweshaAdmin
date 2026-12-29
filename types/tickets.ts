import type { EntitlementStatus, FestDayNumber, PassTier } from './fest';

export type RegistrationSource = 'WEBSITE' | 'ONSPOT' | 'CUSTOM_FORM' | 'GROUP' | 'CONTINGENT' | 'GUEST';
export type TicketSendMode = 'PENDING' | 'FAILED' | 'FORCE';
export type TicketTarget = 'ALL' | 'EVENT' | 'PASS' | 'DAY';
export type TicketEmailStatus = 'NOT_SENT' | 'QUEUED' | 'SENT' | 'FAILED';
export type TicketAction = 'generate' | 'revoke' | 'restore' | 'reset-qr';

export interface TicketFilters {
  target: TicketTarget;
  event_id?: string;
  days?: FestDayNumber[];
  sources: RegistrationSource[];
}

export interface TicketSendRequest extends TicketFilters {
  mode: TicketSendMode;
}

export interface TicketSummary {
  total_users: number;
  matched: number;
  to_send: number;
  sent: number;
  queued: number;
  failed: number;
  not_sent: number;
  awaiting_verification: number;
  revoked: number;
  missing_signature: number;
  without_day: number;
  unmoved_passes: number;
}

export interface TicketFailure {
  user_id: string;
  name: string;
  anwesha_id: string;
  error: string;
  failed_at?: string;
}

export interface TicketPreview {
  summary: TicketSummary;
  failures: TicketFailure[];
}

export interface TicketJob {
  job_id: string;
  status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
  mode: TicketSendMode;
  filters: TicketFilters;
  created_at: string;
  updated_at: string;
  total: number;
  processed: number;
  queued: number;
  skipped: number;
  failed: number;
  error?: string;
}

export interface TicketEvent {
  event_id: string;
  name: string;
  day: FestDayNumber | null;
  team?: string | null;
  closed: boolean;
}

export interface TicketTeam {
  kind: 'GROUP' | 'CONTINGENT';
  label?: string;
  leader?: boolean;
}

export interface TicketDetails {
  name: string;
  anweshaId: string;
  college: string;
  pass: { tier: PassTier; label: string; valid_days: FestDayNumber[]; status: EntitlementStatus; pay_later: boolean } | null;
  accommodation: boolean;
  events: TicketEvent[];
  valid_days: FestDayNumber[];
  registered_from: string[];
  /** An older backend does not send these two. Then the ticket cannot show who leads a contingent. */
  team?: TicketTeam | null;
  fest_days?: { day: number; opens_at?: string }[];
  reason: 'TICKET_REVOKED' | 'NO_PAID_REGISTRATION' | 'ID_NOT_VERIFIED' | 'MISSING_SIGNATURE' | null;
  qrToken: string | null;
  email: { status: TicketEmailStatus; error: string | null; sent_at: string | null; sent_by: string | null; send_count: number };
  revoked: { at: string; by?: string; reason?: string } | null;
}
