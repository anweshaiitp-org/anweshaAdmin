import type {
  AdminWorkshop,
  WorkshopMode,
  WorkshopPosterContentType,
  WorkshopRegistration,
  WorkshopRegistrationStatus,
  WorkshopStatus
} from '@/types/workshops';
import { downloadCsv, formatIST } from '@/lib/festFormat';

export const WORKSHOP_MODES: WorkshopMode[] = ['ONLINE', 'OFFLINE'];
export const WORKSHOP_STATUSES: WorkshopStatus[] = ['DRAFT', 'OPEN', 'CLOSED'];

export const WORKSHOP_MODE_LABELS: Record<WorkshopMode, string> = {
  ONLINE: 'Online',
  OFFLINE: 'Offline'
};

export const WORKSHOP_STATUS_LABELS: Record<WorkshopStatus, string> = {
  DRAFT: 'Draft',
  OPEN: 'Open',
  CLOSED: 'Closed'
};

export const WORKSHOP_STATUS_HINTS: Record<WorkshopStatus, string> = {
  DRAFT: 'Hidden from the website',
  OPEN: 'Listed and accepting registrations',
  CLOSED: 'Listed, registration closed'
};

export const REGISTRATION_STATUS_LABELS: Record<WorkshopRegistrationStatus, string> = {
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled'
};

export const DEFAULT_WORKSHOP_FEES: Record<WorkshopMode, number> = {
  ONLINE: 799,
  OFFLINE: 1199
};

export const DEFAULT_DURATION_LABEL = '2 Days | 6-10 hours';

export const POSTER_CONTENT_TYPES: WorkshopPosterContentType[] = ['image/png', 'image/jpeg', 'image/webp'];
export const POSTER_MAX_BYTES = 5 * 1024 * 1024;

export const isPosterContentType = (value: string): value is WorkshopPosterContentType =>
  POSTER_CONTENT_TYPES.includes(value as WorkshopPosterContentType);

export const workshopFee = (workshop: Pick<AdminWorkshop, 'online_fee' | 'offline_fee'>, mode: WorkshopMode) =>
  mode === 'ONLINE' ? workshop.online_fee : workshop.offline_fee;

export const sortWorkshops = (workshops: AdminWorkshop[]) =>
  [...workshops].sort(
    (a, b) => a.sort_order - b.sort_order || a.start_date.localeCompare(b.start_date) || a.title.localeCompare(b.title)
  );

export const nextSortOrder = (workshops: AdminWorkshop[]) =>
  workshops.length ? Math.max(...workshops.map((workshop) => workshop.sort_order)) + 1 : 1;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const parseWorkshopDate = (value: string) => {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toISOString().slice(0, 10) === value ? date : null;
};

export const addDaysToDate = (value: string, days: number) => {
  const date = parseWorkshopDate(value);
  if (!date) return '';
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const dayFormat = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric' });
const dayMonthFormat = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const fullDateFormat = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

export const formatWorkshopDates = (startDate: string, endDate: string) => {
  const start = parseWorkshopDate(startDate);
  const end = parseWorkshopDate(endDate);
  if (!start || !end) return [startDate, endDate].filter(Boolean).join(' – ') || '—';
  if (startDate === endDate) return fullDateFormat.format(start);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  if (sameYear && start.getUTCMonth() === end.getUTCMonth()) return `${dayFormat.format(start)}–${fullDateFormat.format(end)}`;
  if (sameYear) return `${dayMonthFormat.format(start)} – ${fullDateFormat.format(end)}`;
  return `${fullDateFormat.format(start)} – ${fullDateFormat.format(end)}`;
};

const digitsOf = (value?: string) => (value || '').replace(/\D/g, '');

export interface RegistrationFilters {
  query: string;
  mode: WorkshopMode | 'ALL';
  status: WorkshopRegistrationStatus | 'ALL';
}

const matchesQuery = (registration: WorkshopRegistration, needle: string) => {
  if (!needle) return true;
  const textMatch = [
    registration.full_name,
    registration.email_id,
    registration.phone_number,
    registration.whatsapp_number,
    registration.college_name,
    registration.anwesha_id,
    registration.order_id
  ]
    .filter(Boolean)
    .some((value) => value.toLowerCase().includes(needle));
  const needleDigits = digitsOf(needle);
  return (
    textMatch ||
    (needleDigits.length >= 4 &&
      (digitsOf(registration.phone_number).includes(needleDigits) || digitsOf(registration.whatsapp_number).includes(needleDigits)))
  );
};

export const filterRegistrations = (registrations: WorkshopRegistration[], { query, mode, status }: RegistrationFilters) => {
  const needle = query.trim().toLowerCase();
  return registrations
    .filter(
      (registration) =>
        (mode === 'ALL' || registration.mode === mode) &&
        (status === 'ALL' || registration.status === status) &&
        matchesQuery(registration, needle)
    )
    .sort((a, b) => b.registered_at.localeCompare(a.registered_at));
};

const fileSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'workshop';

export const exportRegistrationsCsv = (workshop: AdminWorkshop, registrations: WorkshopRegistration[]) =>
  downloadCsv(
    `${fileSlug(workshop.title)}-registrations.csv`,
    [
      'Workshop ID',
      'Workshop',
      'Name',
      'Email',
      'Phone',
      'WhatsApp',
      'College',
      'Course',
      'Year of Study',
      'Mode',
      'Amount (INR)',
      'Status',
      'Anwesha ID',
      'User ID',
      'Order ID',
      'Registered At (IST)'
    ],
    registrations.map((registration) => [
      registration.workshop_id,
      workshop.title,
      registration.full_name,
      registration.email_id,
      registration.phone_number,
      registration.whatsapp_number,
      registration.college_name,
      registration.course,
      registration.year_of_study,
      WORKSHOP_MODE_LABELS[registration.mode] || registration.mode,
      registration.amount,
      REGISTRATION_STATUS_LABELS[registration.status] || registration.status,
      registration.anwesha_id,
      registration.user_id,
      registration.order_id,
      formatIST(registration.registered_at, '')
    ])
  );

export const isHttpsUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname);
  } catch {
    return false;
  }
};
