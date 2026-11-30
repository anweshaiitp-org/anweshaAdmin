import type { AdminFestOrder, FestOrder } from '@/types/fest';

const IST_OFFSET_MINUTES = 330;
const IST_SUFFIX = '+05:30';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const formatINR = (value?: number | null) => inr.format(Number(value) || 0);

const istDateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true
});

const istDate = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});

const istDayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

const parse = (iso?: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatIST = (iso?: string | null, fallback = '—') => {
  const date = parse(iso);
  return date ? `${istDateTime.format(date)} IST` : fallback;
};

export const formatISTDate = (iso?: string | null, fallback = '—') => {
  const date = parse(iso);
  return date ? istDate.format(date) : fallback;
};

export const isoToIstInput = (iso?: string | null) => {
  const date = parse(iso);
  if (!date) return '';
  return new Date(date.getTime() + IST_OFFSET_MINUTES * 60000).toISOString().slice(0, 16);
};

export const istInputToIso = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(`${value.length === 16 ? `${value}:00` : value}${IST_SUFFIX}`);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
};

export const hoursBetween = (fromIso: string, toIso: string) => {
  const from = parse(fromIso);
  const to = parse(toIso);
  if (!from || !to) return null;
  return (to.getTime() - from.getTime()) / 3600000;
};

export const crossesMidnightIST = (fromIso: string, toIso: string) => {
  const from = parse(fromIso);
  const to = parse(toIso);
  if (!from || !to) return false;
  return istDayKey.format(from) !== istDayKey.format(to);
};

export const formatDuration = (hours: number) => {
  const whole = Math.floor(hours);
  const minutes = Math.round((hours - whole) * 60);
  return minutes ? `${whole}h ${minutes}m` : `${whole}h`;
};

export const isPast = (iso?: string | null) => {
  const date = parse(iso);
  return Boolean(date && date.getTime() < Date.now());
};

export const isOrderOverdue = (order: Pick<FestOrder, 'status'>, paymentDueAt?: string | null) =>
  order.status === 'PAY_LATER' && isPast(paymentDueAt);

const STUCK_AFTER_MS = 15 * 60000;

export const isFulfilmentRetryable = (order: Pick<FestOrder, 'status' | 'fulfillment_state'>) =>
  (order.fulfillment_state === 'FAILED' || order.fulfillment_state === 'PENDING') &&
  (order.status === 'PAID' || order.status === 'PAY_LATER' || order.status === 'CANCELLED');

export const needsFulfilmentAttention = (order: AdminFestOrder) =>
  isFulfilmentRetryable(order) &&
  (order.fulfillment_state === 'FAILED' || Date.parse(order.updated_at) < Date.now() - STUCK_AFTER_MS);

export const shortId = (id?: string | null, size = 8) => (id ? (id.length > size + 2 ? `${id.slice(0, size)}…` : id) : '—');

const escapeCsv = (value: unknown) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const downloadCsv = (filename: string, header: string[], rows: unknown[][]) => {
  const content = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob([`﻿${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;
