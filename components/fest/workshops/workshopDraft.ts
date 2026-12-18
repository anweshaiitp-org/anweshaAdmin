import type { AdminWorkshop, WorkshopCreatePayload, WorkshopMode, WorkshopStatus, WorkshopUpdatePayload } from '@/types/workshops';
import { paymentLinkError } from '@/lib/paymentLinks';
import { DEFAULT_DURATION_LABEL, DEFAULT_WORKSHOP_FEES, WORKSHOP_MODES, parseWorkshopDate } from './workshopUtils';

export interface WorkshopDraft {
  title: string;
  summary: string;
  description: string;
  start_date: string;
  end_date: string;
  duration_label: string;
  venue: string;
  modes: WorkshopMode[];
  online_fee: string;
  offline_fee: string;
  status: WorkshopStatus;
  sort_order: string;
  payment_link: string;
}

export type WorkshopDraftErrors = Partial<Record<keyof WorkshopDraft, string>>;

const WHOLE_NUMBER = /^\d+$/;

const TEXT_FIELDS = ['title', 'summary', 'description', 'start_date', 'end_date', 'duration_label', 'venue'] as const;

export const feeField = (mode: WorkshopMode) => (mode === 'ONLINE' ? 'online_fee' : 'offline_fee');

export const emptyWorkshopDraft = (sortOrder: number): WorkshopDraft => ({
  title: '',
  summary: '',
  description: '',
  start_date: '',
  end_date: '',
  duration_label: DEFAULT_DURATION_LABEL,
  venue: '',
  modes: [...WORKSHOP_MODES],
  online_fee: String(DEFAULT_WORKSHOP_FEES.ONLINE),
  offline_fee: String(DEFAULT_WORKSHOP_FEES.OFFLINE),
  status: 'DRAFT',
  sort_order: String(sortOrder),
  payment_link: ''
});

export const draftFromWorkshop = (workshop: AdminWorkshop): WorkshopDraft => ({
  title: workshop.title || '',
  summary: workshop.summary || '',
  description: workshop.description || '',
  start_date: workshop.start_date || '',
  end_date: workshop.end_date || '',
  duration_label: workshop.duration_label || '',
  venue: workshop.venue || '',
  modes: WORKSHOP_MODES.filter((mode) => workshop.modes.includes(mode)),
  online_fee: String(workshop.online_fee ?? DEFAULT_WORKSHOP_FEES.ONLINE),
  offline_fee: String(workshop.offline_fee ?? DEFAULT_WORKSHOP_FEES.OFFLINE),
  status: workshop.status,
  sort_order: String(workshop.sort_order ?? 0),
  payment_link: workshop.payment_link || ''
});

export const validateWorkshopDraft = (draft: WorkshopDraft): WorkshopDraftErrors => {
  const errors: WorkshopDraftErrors = {};
  if (!draft.title.trim()) errors.title = 'Enter a title';
  if (!draft.start_date) errors.start_date = 'Pick a start date';
  else if (!parseWorkshopDate(draft.start_date)) errors.start_date = 'Enter a valid date';
  if (!draft.end_date) errors.end_date = 'Pick an end date';
  else if (!parseWorkshopDate(draft.end_date)) errors.end_date = 'Enter a valid date';
  else if (!errors.start_date && draft.end_date < draft.start_date) errors.end_date = 'Must be on or after the start date';
  if (!draft.modes.length) errors.modes = 'Offer at least one mode';
  draft.modes.forEach((mode) => {
    const field = feeField(mode);
    if (!WHOLE_NUMBER.test(draft[field].trim())) errors[field] = 'Enter a whole number of 0 or more';
  });
  if (!WHOLE_NUMBER.test(draft.sort_order.trim())) errors.sort_order = 'Enter a whole number of 0 or more';
  const linkError = paymentLinkError(draft.payment_link);
  if (linkError) errors.payment_link = linkError;
  return errors;
};

const optionalText = (value: string) => value.trim() || undefined;

export const toCreatePayload = (draft: WorkshopDraft): WorkshopCreatePayload => {
  const modes = WORKSHOP_MODES.filter((mode) => draft.modes.includes(mode));
  return {
    title: draft.title.trim(),
    summary: optionalText(draft.summary),
    description: optionalText(draft.description),
    start_date: draft.start_date,
    end_date: draft.end_date,
    duration_label: optionalText(draft.duration_label),
    venue: optionalText(draft.venue),
    modes,
    ...(modes.includes('ONLINE') ? { online_fee: Number(draft.online_fee.trim()) } : {}),
    ...(modes.includes('OFFLINE') ? { offline_fee: Number(draft.offline_fee.trim()) } : {}),
    status: draft.status,
    sort_order: Number(draft.sort_order.trim()),
    payment_link: optionalText(draft.payment_link)
  };
};

const sameModes = (a: WorkshopMode[], b: WorkshopMode[]) => a.length === b.length && a.every((mode) => b.includes(mode));

export const toUpdatePayload = (draft: WorkshopDraft, workshop: AdminWorkshop): WorkshopUpdatePayload => {
  const next = toCreatePayload(draft);
  const payload: WorkshopUpdatePayload = {};
  TEXT_FIELDS.forEach((field) => {
    const value = next[field] ?? '';
    if (value !== (workshop[field] || '')) payload[field] = value;
  });
  const modesChanged = !sameModes(next.modes, workshop.modes);
  if (modesChanged) payload.modes = next.modes;
  if (next.online_fee !== undefined && (modesChanged || next.online_fee !== workshop.online_fee)) payload.online_fee = next.online_fee;
  if (next.offline_fee !== undefined && (modesChanged || next.offline_fee !== workshop.offline_fee)) payload.offline_fee = next.offline_fee;
  if (next.status !== workshop.status) payload.status = next.status;
  if (next.sort_order !== workshop.sort_order) payload.sort_order = next.sort_order;
  const paymentLink = next.payment_link ?? '';
  if (paymentLink !== (workshop.payment_link || '')) payload.payment_link = paymentLink || null;
  return payload;
};
