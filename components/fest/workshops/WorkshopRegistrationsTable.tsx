import React from 'react';
import type { WorkshopRegistration } from '@/types/workshops';
import { formatINR, formatIST } from '@/lib/festFormat';
import { festDivide, festMuted, festRowHover, festTableHead } from '../styles';
import { RegistrationStatusPill, WorkshopModePill } from './WorkshopBadges';

interface WorkshopRegistrationsTableProps {
  registrations: WorkshopRegistration[];
  dark: boolean;
}

const COLUMNS = [
  'Name',
  'Email',
  'Phone',
  'WhatsApp',
  'College',
  'Course',
  'Year',
  'Mode',
  'Amount',
  'Status',
  'Anwesha ID',
  'Order ID',
  'Registered at (IST)'
];

const rowKey = (registration: WorkshopRegistration) => `${registration.user_id}:${registration.order_id}`;

const orDash = (value?: string | null) => value || '—';

function RegistrationRow({ registration, dark }: { registration: WorkshopRegistration; dark: boolean }) {
  const muted = festMuted(dark);
  const cancelled = registration.status === 'CANCELLED';
  return (
    <tr className={`transition-colors ${festRowHover(dark)} ${cancelled ? 'opacity-60' : ''}`}>
      <td className="py-3 px-4 font-semibold whitespace-nowrap">{orDash(registration.full_name)}</td>
      <td className="py-3 px-4 text-xs">
        <span className="block max-w-[220px] truncate" title={registration.email_id}>{orDash(registration.email_id)}</span>
      </td>
      <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">{orDash(registration.phone_number)}</td>
      <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">{orDash(registration.whatsapp_number)}</td>
      <td className="py-3 px-4 text-xs">
        <span className="block max-w-[220px] truncate" title={registration.college_name}>{orDash(registration.college_name)}</span>
      </td>
      <td className="py-3 px-4 text-xs whitespace-nowrap">{orDash(registration.course)}</td>
      <td className="py-3 px-4 text-xs whitespace-nowrap">{orDash(registration.year_of_study)}</td>
      <td className="py-3 px-4">
        <WorkshopModePill mode={registration.mode} />
      </td>
      <td className="py-3 px-4 font-semibold tabular-nums whitespace-nowrap">{formatINR(registration.amount)}</td>
      <td className="py-3 px-4">
        <RegistrationStatusPill status={registration.status} />
      </td>
      <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">{orDash(registration.anwesha_id)}</td>
      <td className={`py-3 px-4 text-xs font-mono whitespace-nowrap ${muted}`}>{orDash(registration.order_id)}</td>
      <td className={`py-3 px-4 text-xs whitespace-nowrap ${muted}`}>{formatIST(registration.registered_at)}</td>
    </tr>
  );
}

function RegistrationCard({ registration, dark }: { registration: WorkshopRegistration; dark: boolean }) {
  const muted = festMuted(dark);
  return (
    <div className={`p-4 space-y-2 ${registration.status === 'CANCELLED' ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{orDash(registration.full_name)}</p>
          <p className={`text-[11px] font-mono truncate ${muted}`}>{orDash(registration.anwesha_id)}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <WorkshopModePill mode={registration.mode} />
          <RegistrationStatusPill status={registration.status} />
        </div>
      </div>
      <div className="text-xs space-y-0.5">
        <p className="truncate">{orDash(registration.email_id)}</p>
        <p className={`font-mono ${muted}`}>
          {orDash(registration.phone_number)} · WhatsApp {orDash(registration.whatsapp_number)}
        </p>
        <p className={`truncate ${muted}`}>
          {orDash(registration.college_name)} · {orDash(registration.course)} · {orDash(registration.year_of_study)}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-bold text-sm tabular-nums">{formatINR(registration.amount)}</span>
        <span className={muted}>
          <span className="font-mono">{orDash(registration.order_id)}</span> · {formatIST(registration.registered_at)}
        </span>
      </div>
    </div>
  );
}

export default function WorkshopRegistrationsTable({ registrations, dark }: WorkshopRegistrationsTableProps) {
  return (
    <>
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className={festTableHead(dark)}>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} className="py-3 px-4 whitespace-nowrap">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={festDivide(dark)}>
            {registrations.map((registration) => (
              <RegistrationRow key={rowKey(registration)} registration={registration} dark={dark} />
            ))}
          </tbody>
        </table>
      </div>
      <div className={`md:hidden ${festDivide(dark)}`}>
        {registrations.map((registration) => (
          <RegistrationCard key={rowKey(registration)} registration={registration} dark={dark} />
        ))}
      </div>
    </>
  );
}
