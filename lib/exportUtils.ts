import { csvQuoted } from '@/lib/csvCell';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { fetchUsers } from '@/lib/userService';
import { fetchAllRegistrations, fetchEventRegistrationsPaginated } from '@/lib/registrationService';
import { fetchEvents, fetchSpecialEvents, mergeEvents } from '@/lib/eventService';
import { fetchPaymentList } from '@/lib/paymentService';
import type { FestPerson } from '@/types/fest';
import type { User, UserListResponse } from '@/types/users';
import { toast } from 'sonner';

export type ExportFormat = 'csv' | 'pdf' | 'excel';

// ==========================================
// 1. CSV, EXCEL & PDF CORE GENERATORS
// ==========================================

export const downloadExcel = (
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
) => {
  const worksheetData = [
    headers,
    ...rows.map(row => row.map(cell => (cell === null || cell === undefined ? '' : cell)))
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName || 'Data');
  
  const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const downloadCSV = (filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) => {
  const escapeCell = csvQuoted;

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map(row => row.map(escapeCell).join(','))
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const downloadPDF = (
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
  filename: string
) => {
  const doc = new jsPDF({
    orientation: headers.length > 6 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4'
  });

  const timestamp = new Date().toLocaleString();

  // Header Banner
  doc.setFillColor(30, 58, 138); // Dark Indigo/Blue
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 45, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text("Anwesha 2027", 24, 28);

  // Subtitle & Metadata
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(13);
  doc.text(title, 24, 68);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`${subtitle ? `${subtitle}, ` : ''}${rows.length} rows, made on ${timestamp}`, 24, 82);

  // Table
  autoTable(doc, {
    startY: 95,
    head: [headers],
    body: rows.map(r => r.map(c => (c === null || c === undefined ? '' : String(c)))),
    theme: 'striped',
    styles: {
      fontSize: 8,
      cellPadding: 4,
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    margin: { left: 24, right: 24 },
    didDrawPage: (data) => {
      // Footer page numbering
      const str = `Page ${data.pageNumber}`;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(str, doc.internal.pageSize.getWidth() - 60, doc.internal.pageSize.getHeight() - 15);
    }
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
};

type Cell = string | number | boolean | null | undefined;

const today = () => new Date().toISOString().split('T')[0];
const time = (value?: string | null) => (value ? new Date(value).toLocaleString() : '');

function save(format: ExportFormat, file: string, title: string, headers: string[], rows: Cell[][]) {
  const name = `${file}_${today()}`;
  if (format === 'csv') downloadCSV(name, headers, rows);
  else if (format === 'excel') downloadExcel(name, 'Data', headers, rows);
  else downloadPDF(title, '', headers, rows.map((row) => row.map((cell) => cell ?? '')) as Parameters<typeof downloadPDF>[3], name);
}

/** Runs one export. Nothing is saved when any part of the data could not be loaded. */
async function run(what: string, work: () => Promise<number>) {
  try {
    const count = await work();
    if (count) toast.success(`${count} ${what} saved.`);
    else toast.error(`There are no ${what} to export.`);
  } catch (error) {
    toast.error(`Nothing was exported. ${error instanceof Error ? error.message : 'Please try again.'}`);
  }
}

function check(res: { success: boolean; message?: string }) {
  if (!res.success) throw new Error(res.message || 'The list could not be loaded.');
}

/** The server sorts the whole list for every page, so an export asks for few large pages. */
const EXPORT_PAGE = 500;

export const exportAllUsers = (format: ExportFormat, onProgress?: (msg: string) => void) =>
  run('users', async () => {
    const users: User[] = [];
    let key: string | undefined;
    do {
      onProgress?.(`Loaded ${users.length}`);
      const res: UserListResponse = await fetchUsers({ limit: EXPORT_PAGE, lastKey: key });
      check(res);
      users.push(...res.users);
      key = res.pagination?.nextLastKey;
    } while (key);
    if (users.length) {
      save(format, 'anwesha_users', 'Users',
        ['Anwesha ID', 'Name', 'Email', 'Phone', 'College', 'Role', 'User type', 'Email verified', 'ID card', 'Registered on'],
        users.map((u) => [u.anwesha_id, u.full_name, u.email_id, u.phone_number, u.college_name || u.collage_name, u.role, u.user_type, u.is_email_verified ? 'Yes' : 'No', u.id_card_status, time(u.time_of_registration)]));
    }
    return users.length;
  });

interface AnyRegistration {
  registration_type?: string; registration_id?: string; event_id?: string; event_name?: string; is_special?: boolean;
  anwesha_id?: string; full_name?: string; email_id?: string; phone_number?: string; college_name?: string; collage_name?: string;
  team_id?: string; team_name?: string; leader_anwesha_id?: string; member_count?: number; current_team_size?: number;
  members?: { anwesha_id?: string; full_name?: string }[]; payment_status?: string; date_of_registration?: string;
}

async function allPages(load: (page: number) => Promise<{ success: boolean; data: unknown[]; total_registrations: number }>, onProgress?: (msg: string) => void) {
  const rows: AnyRegistration[] = [];
  for (let page = 1; ; page++) {
    const res = await load(page);
    check(res);
    const items = (res.data || []) as AnyRegistration[];
    rows.push(...items);
    onProgress?.(`Loaded ${rows.length}`);
    if (!items.length || rows.length >= res.total_registrations) return rows;
  }
}

export const exportAllRegistrations = (format: ExportFormat, onProgress?: (msg: string) => void) =>
  run('registrations', async () => {
    const rows = await allPages((page) => fetchAllRegistrations(page, 100), onProgress);
    if (rows.length) {
      save(format, 'anwesha_registrations', 'Registrations',
        ['Type', 'Event ID', 'Event', 'Special', 'Anwesha ID', 'Name or team', 'People', 'Payment', 'Registered'],
        rows.map((r) => {
          const solo = r.registration_type === 'solo';
          return [solo ? 'Solo' : 'Team', r.event_id, r.event_name, r.is_special ? 'Yes' : 'No', solo ? r.anwesha_id : r.leader_anwesha_id, solo ? r.full_name : r.team_name, solo ? 1 : r.member_count, r.payment_status, time(r.date_of_registration)];
        }));
    }
    return rows.length;
  });

export const exportEventRegistrations = (eventId: string, eventName: string, format: ExportFormat, onProgress?: (msg: string) => void) =>
  run('registrations', async () => {
    let team = false;
    const rows = await allPages(async (page) => {
      const res = await fetchEventRegistrationsPaginated(eventId, page, 100);
      team = res.registration_type === 'team';
      return res;
    }, onProgress);
    if (rows.length) {
      const file = `anwesha_${eventName.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      if (team) {
        save(format, file, eventName, ['Team ID', 'Team', 'Leader', 'Members', 'People', 'Payment', 'Registered'],
          rows.map((t) => [t.team_id, t.team_name, t.leader_anwesha_id, (t.members || []).map((m) => m.anwesha_id || m.full_name).join(', '), t.member_count || t.current_team_size, t.payment_status, time(t.date_of_registration)]));
      } else {
        save(format, file, eventName, ['Registration ID', 'Anwesha ID', 'Name', 'Email', 'Phone', 'College', 'Payment', 'Registered'],
          rows.map((s) => [s.registration_id, s.anwesha_id, s.full_name, s.email_id, s.phone_number, s.college_name || s.collage_name, s.payment_status, time(s.date_of_registration)]));
      }
    }
    return rows.length;
  });

export const exportAllEvents = (format: ExportFormat) =>
  run('events', async () => {
    const [regular, special] = await Promise.all([fetchEvents(), fetchSpecialEvents()]);
    check(regular);
    check(special);
    const specialIds = new Set(special.events.map((event) => event.id));
    const rows = mergeEvents(regular.events, special.events).map((event) => ({ event, special: specialIds.has(event.id) }));
    if (rows.length) {
      save(format, 'anwesha_events', 'Events',
        ['Event ID', 'Name', 'Type', 'Fee (INR)', 'Smallest team', 'Largest team', 'Venue', 'Starts', 'Ends', 'Registration closes'],
        rows.map(({ event: e, special: s }) => [e.id, e.name, s ? e.special_event_type || 'Special' : 'Regular', e.registration_fee ?? 0, e.min_team_size || 1, e.max_team_size || 1, e.venue, time(e.start_time), time(e.end_time), time(e.registration_deadline)]));
    }
    return rows.length;
  });

export const exportAllPayments = (format: ExportFormat, onProgress?: (msg: string) => void) =>
  run('payments', async () => {
    const payments: Awaited<ReturnType<typeof fetchPaymentList>>['payments'] = [];
    let cursor: string | null = null;
    do {
      const res: Awaited<ReturnType<typeof fetchPaymentList>> = await fetchPaymentList({ limit: EXPORT_PAGE, cursor });
      check(res);
      payments.push(...res.payments);
      cursor = res.next_cursor;
      onProgress?.(`Loaded ${payments.length}`);
    } while (cursor);
    if (payments.length) {
      save(format, 'anwesha_payments', 'Payments',
        ['Payment ID', 'Merchant ID', 'Anwesha ID', 'Name', 'For', 'Event or team', 'Amount (INR)', 'Paid (INR)', 'Status', 'Mode', 'Bank', 'Reason it failed', 'Date'],
        payments.map((p) => [p.paymentId, p.merch_txn_id, p.anwesha_id, p.full_name, p.domain?.replace(/_/g, ' '), p.event_id || p.team_id, p.amount, p.amount_paid, p.payment_status, p.payment_mode, p.bank_name, p.failure_reason, time(p.created_at)]));
    }
    return payments.length;
  });

interface Attendee { name?: string; full_name?: string; email?: string; email_id?: string; phone?: string; phone_number?: string; college?: string; college_name?: string; collage_name?: string; anwesha_id?: string }

export const exportGateAttendees = (gate: string, status: string, attendees: Attendee[], format: ExportFormat) =>
  run('attendees', async () => {
    const gateName = gate === 'MAIN_GATE' ? 'Main gate' : 'Fest arena';
    const place = status === 'INSIDE' ? 'Inside' : 'Outside';
    if (attendees.length) {
      save(format, `gate_${gate.toLowerCase()}_${status.toLowerCase()}`, `${gateName}, ${place.toLowerCase()}`,
        ['Name', 'Email', 'Phone', 'College', 'Anwesha ID', 'Gate', 'Status'],
        attendees.map((u) => [u.name || u.full_name, u.email || u.email_id, u.phone || u.phone_number, u.college || u.college_name || u.collage_name, u.anwesha_id, gateName, place]));
    }
    return attendees.length;
  });

export const exportFestPeople = (people: FestPerson[], passDates: string, file: string, title: string, format: ExportFormat) =>
  run('people', async () => {
    if (people.length) {
      const held = (status: string | null) => (status === 'PAYMENT_DUE' ? 'Pays later' : status ? 'Paid' : 'No');
      save(format, file, title,
        ['Anwesha ID', 'Name', 'Email', 'Phone', 'College', 'Gender', 'ID card', 'Pass', 'Pass dates', 'Accommodation', 'Room', 'Hostel', 'Registered on'],
        people.map((p) => [p.anwesha_id, p.full_name, p.email_id, p.phone_number, p.college_name, p.gender, p.id_card_status, held(p.pass_status), p.pass_status ? passDates : '', held(p.accommodation_status), p.room_number, p.room_address, time(p.registered_at)]));
    }
    return people.length;
  });
