'use client';

import React from 'react';
import Link from 'next/link';
import { FiChevronRight, FiExternalLink, FiHome } from 'react-icons/fi';
import type { TeamRequest } from '@/types/fest';
import { formatIST } from '@/lib/festFormat';
import { FormTypePill, TeamRequestStatusPill } from '../StatusPill';
import { festDivide, festMuted, festRowHover, festTableHead } from '../styles';

interface TeamRequestsListProps {
  requests: TeamRequest[];
  dark: boolean;
  onOpen: (request: TeamRequest) => void;
}

const openOnEnter = (request: TeamRequest, onOpen: (request: TeamRequest) => void) => (event: React.KeyboardEvent) => {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    onOpen(request);
  }
};

function FormLink({ formId }: { formId: string }) {
  return (
    <Link
      href={`/admin/forms/${encodeURIComponent(formId)}`}
      onClick={(event) => event.stopPropagation()}
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-500 hover:underline"
      title={`Open form ${formId}`}
    >
      <FiExternalLink size={11} /> Form
    </Link>
  );
}

function SizeCell({ request, dark }: { request: TeamRequest; dark: boolean }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="font-bold text-sm tabular-nums">{request.expected_members}</span>
      <span className={festMuted(dark)}>members</span>
      {request.needs_accommodation && (
        <span title="Needs accommodation" className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-500">
          <FiHome size={12} /> Beds
        </span>
      )}
    </div>
  );
}

function RequestRow({ request, dark, onOpen }: { request: TeamRequest; dark: boolean; onOpen: (request: TeamRequest) => void }) {
  return (
    <tr tabIndex={0} onClick={() => onOpen(request)} onKeyDown={openOnEnter(request, onOpen)} className={`cursor-pointer transition-colors outline-none focus-visible:bg-violet-500/10 ${festRowHover(dark)}`}>
      <td className="py-3 px-4 align-top">
        <div className={`text-sm ${request.status === 'NEW' ? 'font-bold' : 'font-semibold'}`}>{request.college_name}</div>
        <div className={`text-[11px] mt-0.5 ${festMuted(dark)}`}>
          {request.city ? `${request.city} · ` : ''}
          <span className="font-mono">{request.request_id}</span>
        </div>
      </td>
      <td className="py-3 px-4 align-top">
        <FormTypePill type={request.request_type} />
        {request.request_type === 'GROUP' && (
          <div className={`text-[11px] mt-1 truncate max-w-[180px] ${festMuted(dark)}`} title={request.event_name}>
            {request.event_name || 'Unknown event'}
          </div>
        )}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-medium text-sm">{request.leader_name}</div>
        <div className={`truncate max-w-[220px] ${festMuted(dark)}`} title={request.leader_email}>{request.leader_email}</div>
        <div className={`font-mono ${festMuted(dark)}`}>{request.leader_phone}</div>
      </td>
      <td className="py-3 px-4 align-top">
        <SizeCell request={request} dark={dark} />
      </td>
      <td className="py-3 px-4 align-top">
        <div className="flex flex-col items-start gap-1">
          <TeamRequestStatusPill status={request.status} />
          {request.form_id && <FormLink formId={request.form_id} />}
        </div>
      </td>
      <td className={`py-3 px-4 align-top text-xs whitespace-nowrap ${festMuted(dark)}`}>{formatIST(request.created_at)}</td>
      <td className="py-3 px-4 align-middle text-right">
        <FiChevronRight className={festMuted(dark)} size={16} />
      </td>
    </tr>
  );
}

function RequestCard({ request, dark, onOpen }: { request: TeamRequest; dark: boolean; onOpen: (request: TeamRequest) => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(request)}
      onKeyDown={openOnEnter(request, onOpen)}
      className={`p-4 space-y-2 cursor-pointer transition-colors outline-none focus-visible:bg-violet-500/10 ${festRowHover(dark)}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-sm truncate ${request.status === 'NEW' ? 'font-bold' : 'font-semibold'}`}>{request.college_name}</p>
          <p className={`text-[11px] truncate ${festMuted(dark)}`}>
            {request.city ? `${request.city} · ` : ''}
            <span className="font-mono">{request.request_id}</span>
          </p>
        </div>
        <TeamRequestStatusPill status={request.status} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <FormTypePill type={request.request_type} />
        {request.request_type === 'GROUP' && <span className={`text-[11px] truncate ${festMuted(dark)}`}>{request.event_name || 'Unknown event'}</span>}
      </div>
      <div className="text-xs">
        <p className="font-medium">{request.leader_name}</p>
        <p className={`truncate ${festMuted(dark)}`}>
          {request.leader_email} · <span className="font-mono">{request.leader_phone}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SizeCell request={request} dark={dark} />
        <div className="flex items-center gap-3">
          {request.form_id && <FormLink formId={request.form_id} />}
          <span className={`text-[11px] ${festMuted(dark)}`}>{formatIST(request.created_at)}</span>
        </div>
      </div>
    </div>
  );
}

export default function TeamRequestsList({ requests, dark, onOpen }: TeamRequestsListProps) {
  return (
    <>
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className={festTableHead(dark)}>
            <tr>
              <th className="py-3 px-4">College</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Leader</th>
              <th className="py-3 px-4">Size</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Submitted</th>
              <th className="py-3 px-4">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className={festDivide(dark)}>
            {requests.map((request) => (
              <RequestRow key={request.request_id} request={request} dark={dark} onOpen={onOpen} />
            ))}
          </tbody>
        </table>
      </div>
      <div className={`md:hidden ${festDivide(dark)}`}>
        {requests.map((request) => (
          <RequestCard key={request.request_id} request={request} dark={dark} onOpen={onOpen} />
        ))}
      </div>
    </>
  );
}
