export const CONTACT_STATUSES = ['NEW', 'SEEN', 'CONTACTED', 'RESOLVED', 'DISCARDED'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

/** One row of the contact spreadsheet. */
export interface ContactMessage {
  id: string;
  status: ContactStatus;
  time: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  /** Who set the status, and when. Empty until someone does. */
  by: string;
  on: string;
}
