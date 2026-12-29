const IST = 'Asia/Kolkata';
const valid = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** 28 Jan 2027 */
export const day = (value?: string | number | null, empty = '—') =>
  valid(value)?.toLocaleDateString('en-IN', { timeZone: IST, day: 'numeric', month: 'short', year: 'numeric' }) || empty;

/** 28 Jan 2027, 7:30 pm. Always in Indian time, wherever the browser is. */
export const dayTime = (value?: string | number | null, empty = '—') =>
  valid(value)?.toLocaleString('en-IN', { timeZone: IST, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) || empty;

export const rupees = (value?: number | null) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const count = (value?: number | null) => Number(value || 0).toLocaleString('en-IN');
export const plural = (value: number, one: string, many = `${one}s`) => `${count(value)} ${value === 1 ? one : many}`;
export const errorText = (error: unknown, fallback: string) => (error instanceof Error && error.message ? error.message : fallback);
