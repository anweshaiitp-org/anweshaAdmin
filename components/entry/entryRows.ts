import { readDelimited } from '@/lib/delimited';

export interface EntryRow { name: string; email: string; phone: string; aadhar: string; college: string; gender: string }
export interface EntryResult {
  user_id: string;
  anwesha_id: string;
  email_id: string;
  full_name: string;
  event_id?: string;
  is_new_user?: boolean;
  credentials_sent?: boolean;
  id_upload_requested?: boolean;
  id_card_status?: string | null;
  note?: string;
}
export interface EntryFailure { row: EntryRow; reason: string }

/** The backend takes this many in one go. */
export const MAX_ROWS = 150;
export const emptyRow = (): EntryRow => ({ name: '', email: '', phone: '', aadhar: '', college: '', gender: '' });
export const COLUMNS: { key: keyof EntryRow; title: string; type?: string; needed?: boolean }[] = [
  { key: 'name', title: 'Full name', needed: true },
  { key: 'email', title: 'Email', type: 'email', needed: true },
  { key: 'phone', title: 'Phone', type: 'tel', needed: true },
  { key: 'aadhar', title: 'Aadhaar number' },
  { key: 'college', title: 'College' },
  { key: 'gender', title: 'Gender' },
];

/** Understands M, Male, F and Female in any case. */
export const readGender = (value?: string): 'MALE' | 'FEMALE' | '' => {
  const text = (value || '').trim().toUpperCase();
  return text === 'M' || text === 'MALE' ? 'MALE' : text === 'F' || text === 'FEMALE' ? 'FEMALE' : '';
};

export const readRows = (text: string): EntryRow[] =>
  readDelimited(text)
    .filter((cells) => cells.length >= 2 && !['name', 'full name', 'fullname'].includes(cells[0].toLowerCase()))
    .map(([name = '', email = '', phone = '', aadhar = '', college = '', gender = '']) => ({ name, email, phone, aadhar, college, gender: readGender(gender) }));

/** What is wrong with a row, before it is sent. */
export const rowProblem = (row: EntryRow, needsGender: boolean): string => {
  if (!row.name.trim()) return 'Name is missing';
  if (!/^\S+@\S+\.\S+$/.test(row.email.trim())) return 'Email is not valid';
  if (row.phone.replace(/\D/g, '').length < 10) return 'Phone needs 10 digits';
  if (needsGender && !readGender(row.gender)) return 'Gender is needed for a stay';
  return '';
};
