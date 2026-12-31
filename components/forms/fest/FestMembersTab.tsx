'use client';

import React, { useMemo } from 'react';

import type { AdminFestFormMember } from '@/types/fest';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { ACCOMMODATION_LABEL, MEMBER_STATUS_LABELS, MEMBER_STATUSES, PASS_LABEL } from '@/lib/festConstants';
import { downloadCsv, formatISTDate } from '@/lib/festFormat';
import EntryName from '../EntryName';
import { useEntryActions } from '../useEntryActions';
import OrdersToolbar from '@/components/fest/orders/OrdersToolbar';
import Badge from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/States';
import { control } from '@/components/ui/styles';
import { useUrlState } from '@/hooks/useUrlState';
import { plural } from '@/lib/format';
import { EntitlementPill, MemberStatusPill } from '@/components/fest/StatusPill';
import { festCard, festDivide, festMuted, festRowHover, festTableHead } from '@/components/fest/styles';

interface FestMembersTabProps {
  formId: string;
  group: boolean;
  members: AdminFestFormMember[];
  onOpenOrder: (orderId: string) => void;
  onChanged: () => void;
}

const exportMembers = (formId: string, members: AdminFestFormMember[]) =>
  downloadCsv(
    `form-${formId}-members.csv`,
    ['Member ID', 'Status', 'Name', 'Email', 'Phone', 'Gender', 'DOB', 'College', 'College ID', 'Aadhaar Number', 'Aadhaar Uploaded', 'College ID Uploaded', 'Pass', 'Pass Status', 'Valid Days', 'Accommodation', 'Accommodation Status', 'Room', 'Anwesha ID', 'User ID', 'Order ID', 'Added On'],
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
      member.college_id_uploaded ? 'Yes' : 'No',
      member.pass_tier ? PASS_LABEL : '',
      member.entitlement?.pass?.status || '',
      member.entitlement?.pass?.valid_days.join(' ') || '',
      member.accommodation ? 'Yes' : '',
      member.entitlement?.accommodation?.status || '',
      member.entitlement?.accommodation?.room_number || '',
      member.anwesha_id || '',
      member.user_id || '',
      member.order_id || '',
      member.created_at
    ])
  );

function MemberRow({ member, onOpenOrder, actions }: { member: AdminFestFormMember; onOpenOrder: (orderId: string) => void; actions?: React.ReactNode }) {
  const pass = member.entitlement?.pass;
  const stay = member.entitlement?.accommodation;
  return (
    <tr className={festRowHover()}>
      <td className="py-3 px-4 align-top">
        <div><EntryName name={member.full_name} userId={member.user_id} deleted={member.account_deleted} /> {member.is_leader && <Badge tone="brand">Leader</Badge>}</div>
        <div className={`text-xs ${festMuted()}`}>{member.email_id}</div>
        <div className={`text-xs ${festMuted()}`}>{member.phone_number}</div>
        {member.anwesha_id && <div className="text-xs font-mono text-ink-3">{member.anwesha_id}</div>}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-medium">{member.college_name || '—'}</div>
        <div className={`font-mono ${festMuted()}`}>{member.college_id_number}</div>
        {!member.college_id_uploaded && <Badge tone="wait">College ID not uploaded</Badge>}
        <div className={festMuted()}>{member.gender}, {formatISTDate(member.dob, member.dob)}</div>
      </td>
      <td className="py-3 px-4 align-top">
        <MemberStatusPill status={member.status} />
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <div className="font-semibold mb-1">{member.pass_tier ? PASS_LABEL : '—'}</div>
        <EntitlementPill status={pass?.status} />
        {pass && <div className={`mt-1 ${festMuted()}`}>Days {pass.valid_days.join(', ')}</div>}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {stay || member.accommodation ? (
          <>
            <div className="font-semibold mb-1">{ACCOMMODATION_LABEL}</div>
            <EntitlementPill status={stay?.status} />
            {stay?.room_number && <div className="mt-1 font-semibold">Room {stay.room_number}</div>}
          </>
        ) : (
          <span className={festMuted()}>—</span>
        )}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        <Badge tone={member.aadhar_uploaded ? 'good' : 'neutral'}>{member.aadhar_uploaded ? 'Uploaded' : 'Not uploaded'}</Badge>
        {member.aadhar_number && <div className={`font-mono mt-0.5 ${festMuted()}`}>ends in {member.aadhar_number.slice(-4)}</div>}
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {member.order_id ? (
          <button type="button" onClick={() => onOpenOrder(member.order_id as string)} className="font-mono text-accent-ink hover:underline">
            {member.order_id}
          </button>
        ) : (
          <span className={festMuted()}>—</span>
        )}
      </td>
      {actions && <td className="py-3 px-4 align-top">{actions}</td>}
    </tr>
  );
}

export default function FestMembersTab({ formId, group, members, onOpenOrder, onChanged }: FestMembersTabProps) {
  const actions = useEntryActions(formId, onChanged);
  const [query, setQuery] = useUrlState('q', '');
  const [status, setStatus] = useUrlState('member', 'ALL');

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
  const [size, setSize] = useRows();
  const list = usePaged(visible, size, { key: `${query}|${status}`, name: 'members' });

  return (
    <div className="space-y-4">
      <OrdersToolbar
        query={query}
        onQuery={setQuery}
        placeholder="Name, email, phone or room"
        canExport={visible.length > 0}
        onExport={() => exportMembers(formId, visible)}
        summary={visible.length === members.length ? plural(members.length, 'member') : `${visible.length} of ${plural(members.length, 'member')}`}
      >
        <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)} className={control}>
          <option value="ALL">Any status</option>
          {MEMBER_STATUSES.map((entry) => <option key={entry} value={entry}>{MEMBER_STATUS_LABELS[entry]} ({members.filter((member) => member.status === entry).length})</option>)}
        </select>
        <RowsSelect value={size} onChange={setSize} />
      </OrdersToolbar>

      <div className={`overflow-hidden ${festCard()}`}>
        {visible.length === 0 ? (
          <EmptyState title={members.length ? 'No one matches' : 'No members yet'}>{members.length ? 'Change the search or the filter.' : group ? 'Members appear when they fill in the form.' : 'The leader and the members appear when they fill in the form.'}</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={festTableHead()}>
                <tr>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">College</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Pass</th>
                  <th className="py-3 px-4">Accommodation</th>
                  <th className="py-3 px-4">Aadhaar</th>
                  <th className="py-3 px-4">Order</th>
                  {actions.any && <th className="py-3 px-4"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody className={festDivide()}>
                {list.shown.map((member) => (
                  <MemberRow
                    key={member.member_id}
                    member={member}
                    onOpenOrder={onOpenOrder}
                    actions={actions.any && actions.buttons(
                      { ...member, id: member.member_id, has_account: Boolean(member.user_id) },
                      { edit: member.status === 'DRAFT' || member.status === 'REGISTERED', remove: !member.is_leader }
                    )}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager {...list.pager} />
      {actions.dialogs}
    </div>
  );
}
