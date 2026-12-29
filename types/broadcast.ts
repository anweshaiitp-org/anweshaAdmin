export type BroadcastStatus = 'DRAFT' | 'SENDING' | 'SENT' | 'PARTIAL' | 'FAILED';

export interface BroadcastSummary {
  broadcast_id: string;
  subject: string;
  audience: string;
  target_count?: number;
  sent_count?: number;
  failed_count?: number;
  status?: BroadcastStatus;
  sent_by?: string;
  created_at: string;
  completed_at?: string;
}

export interface Broadcast extends BroadcastSummary {
  event_id?: string;
  target_role?: string;
  anwesha_ids?: string[];
  htmlContent?: string;
  unlayerDesign?: unknown;
}

/** Someone picked by hand. */
export interface Recipient { anwesha_id: string; full_name: string }

/** An email that is being written. */
export interface BroadcastDraft {
  subject: string;
  audience: string;
  eventId: string;
  role: string;
  people: Recipient[];
  /** What the email editor needs to show the email again. */
  design: unknown;
}

export interface EmailContent { html: string; design: unknown }
