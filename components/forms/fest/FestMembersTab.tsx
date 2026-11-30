'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiDownload, FiSearch, FiUsers, FiX } from 'react-icons/fi';
import type { AdminFestFormMember, FormMemberStatus } from '@/types/fest';
import { ACCOMMODATION_LABELS, MEMBER_STATUS_LABELS, MEMBER_STATUSES, PASS_TIER_LABELS } from '@/lib/festConstants';
import { downloadCsv, formatISTDate } from '@/lib/festFormat';
import { EntitlementPill, MemberStatusPill } from '@/components/fest/StatusPill';
import { festCard, festChip, festDivide, festGhostButton, festInput, festMuted, festRowHover, festTableHead } from '@/components/fest/styles';

interface FestMembersTabProps {
  formId: string;
  members: AdminFestFormMember[];
  dark: boolean;
  onOpenOrder: (orderId: string) => void;
}

type StatusFilter = 'ALL' | FormMemberStatus;

const exportMembers = (formId: string, members: AdminFestFormMember[]) =>
  downloadCsv(
    `form-${formId}-members.csv`,
    ['Member ID', 'Status', 'Name', 'Email', 'Phone', 'Gender', 'DOB', 'College', 'College ID', 'Aadhaar Number', 'Aadhaar Uploaded', 'Pass', 'Pass Status', 'Valid Days', 'Accommodation', 'Accommodation Status', 'Room', 'Anwesha ID', 'User ID', 'Order ID', 'Added On'],
    members.map((member) => [
      member.member_id,
      MEMBER_STATUS_LABELS[member.status] || member.status,
      member.full_name,
      member.email_id,
      member.phone_number,
      member.gender,
      member.dob,
      member.college_name,
      member.college_id_number,
      member.aadhar_number || '',
      member.aadhar_uploaded ? 'Yes' : 'No',
      PASS_TIER_LABELS[member.pass_tier] || member.pass_tier,
      member.entitlement?.pass?.status || '',
      member.entitlement?.pass?.valid_days.join(' ') || '',
      member.accommodation_variant ? ACCOMMODATION_LABELS[member.accommodation_variant] : '',
      member.entitlement?.accommodation?.status || '',
      member.entitlement?.accommodation?.room_number || '',
      member.anwesha_id || '',
      member.user_id || '',
      member.order_id || '',
      member.created_at
    ])
  );

function MemberRow({ member, dark, onOpenOrder }: { member: AdminFestFormMember; dark: boolean; onOpenOrder: (orderId: string) => void }) {
  const pass = member.entitlement?.pass;
  const stay = member.entitlement?.accommodation;
  const variant = stay?.variant || member.accommodation_variant;
  return (
    <tr className={festRowHover(dark)}>
      <td className="py-3 px-4 align-top">
        <div className="font-semibold">{member.full_name}</div>
        <div className={`text-xs ${festMuted(dark)}`}>{member.email_id}</div>
        <div className={`text-xs ${festMuted(dark)}`}>{member.phone_number}</div>
        {member.anwesha_id && <div className="text-[11px] font-mono text-violet-500">{member.anwesha_id}</div>}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-medium">{member.college_name || '—'}</div>
        <div className={`font-mono ${festMuted(dark)}`}>{member.college_id_number}</div>
        <div className={festMuted(dark)}>{member.gender} · {formatISTDate(member.dob, member.dob)}</div>
      </td>
      <td className="py-3 px-4 align-top">
        <MemberStatusPill status={member.status} />
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-semibold mb-1">{PASS_TIER_LABELS[member.pass_tier] || member.pass_tier}</div>
        <EntitlementPill status={pass?.status} />
        {pass && <div className={`mt-1 ${festMuted(dark)}`}>Days {pass.valid_days.join(', ')}</div>}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {variant ? (
          <>
            <div className="font-semibold mb-1">{ACCOMMODATION_LABELS[variant]}</div>
            <EntitlementPill status={stay?.status} />
            {stay?.room_number && <div className="mt-1 font-semibold text-violet-500">Room {stay.room_number}</div>}
          </>
        ) : (
          <span className={festMuted(dark)}>—</span>
        )}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <span className={`inline-flex items-center gap-1 font-semibold ${member.aadhar_uploaded ? 'text-emerald-500' : festMuted(dark)}`}>
          {member.aadhar_uploaded ? <FiCheck size={12} /> : <FiX size={12} />} {member.aadhar_uploaded ? 'Uploaded' : 'Not uploaded'}
        </span>
        {member.aadhar_number && <div className={`font-mono mt-0.5 ${festMuted(dark)}`}>•••• {member.aadhar_number.slice(-4)}</div>}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {member.order_id ? (
          <button type="button" onClick={() => onOpenOrder(member.order_id as string)} className="font-mono text-violet-500 hover:underline cursor-pointer">
            {member.order_id}
          </button>
        ) : (
          <span className={festMuted(dark)}>—</span>
        )}
      </td>
    </tr>
  );
}

export default function FestMembersTab({ formId, members, dark, onOpenOrder }: FestMembersTabProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return members.filter(
      (member) =>
        (status === 'ALL' || member.status === status) &&
        (!needle ||
          [member.full_name, member.email_id, member.phone_number, member.anwesha_id, member.college_name, member.entitlement?.accommodation?.room_number]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(needle)))
    );
  }, [members, query, status]);

  const exportCsv = () => {
    if (!visible.length) {
      toast.error('No members to export');
      return;
    }
    exportMembers(formId, visible);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:w-80">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, phone, room…" className={festInput(dark, { icon: true })} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', ...MEMBER_STATUSES] as StatusFilter[]).map((entry) => (
            <button key={entry} type="button" onClick={() => setStatus(entry)} className={festChip(status === entry, dark)}>
              {entry === 'ALL' ? `All (${members.length})` : `${MEMBER_STATUS_LABELS[entry]} (${members.filter((member) => member.status === entry).length})`}
            </button>
          ))}
          <button type="button" onClick={exportCsv} className={festGhostButton(dark)}>
            <FiDownload size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <FiUsers className="mx-auto mb-3 text-gray-500" size={32} />
            <p className="text-base font-semibold">{members.length ? 'No members match the filters' : 'No members yet'}</p>
            {!members.length && <p className="text-xs mt-1 text-gray-500">The leader adds members from the registration portal.</p>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={festTableHead(dark)}>
                <tr>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">College</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Pass</th>
                  <th className="py-3 px-4">Accommodation</th>
                  <th className="py-3 px-4">Aadhaar</th>
                  <th className="py-3 px-4">Order</th>
                </tr>
              </thead>
              <tbody className={festDivide(dark)}>
                {visible.map((member) => (
                  <MemberRow key={member.member_id} member={member} dark={dark} onOpenOrder={onOpenOrder} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
