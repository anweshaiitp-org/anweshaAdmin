'use client';

import React, { useMemo } from 'react';
import PersonLink from '@/components/users/PersonLink';
import type { FormRegistration } from '@/types/forms';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { useUrlState } from '@/hooks/useUrlState';
import { downloadCsv } from '@/lib/festFormat';
import { dayTime, plural, rupees } from '@/lib/format';
import EntryName from '../EntryName';
import { useEntryActions } from '../useEntryActions';
import OrdersToolbar from '@/components/fest/orders/OrdersToolbar';
import { Status } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

const HEAD = ['Registration ID', 'Type', 'Team', 'Anwesha ID', 'Name', 'Email', 'Phone', 'College', 'College ID', 'Date of birth', 'Aadhaar number', 'Payment', 'Amount paid', 'Registration', 'Registered on'];
const cells = (row: FormRegistration) => [
  row.registration_id, row.type, row.team_name, row.anwesha_id, row.full_name, row.email_id, row.phone_number, row.college_name, row.college_id_number,
  row.dob, row.aadhar_id_number, row.payment_status, row.amount_paid, row.registration_status, dayTime(row.date_of_registration, ''),
];

interface Props { formId: string; people: FormRegistration[]; onRefresh: () => void; onChanged: () => void; refreshing: boolean }

/** Everyone who registered through this form. */
export default function FormPeople({ formId, people, onRefresh, onChanged, refreshing }: Props) {
  const actions = useEntryActions(formId, onChanged);
  const [query, setQuery] = useUrlState('q', '');
  const [payment, setPayment] = useUrlState('payment', '');
  const payments = useMemo(() => [...new Set(people.map((row) => (row.payment_status || 'PENDING').toUpperCase()))].sort(), [people]);
  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    return people.filter((row) =>
      (!payment || (row.payment_status || 'PENDING').toUpperCase() === payment)
      && (!text || [row.full_name, row.email_id, row.anwesha_id, row.phone_number, row.college_name, row.registration_id, row.team_name].some((value) => (value || '').toLowerCase().includes(text))));
  }, [people, query, payment]);
  const [size, setSize] = useRows();
  const list = usePaged(shown, size, { key: `${query}|${payment}`, name: 'people' });

  return (
    <div className="space-y-4">
      <OrdersToolbar
        query={query}
        onQuery={setQuery}
        placeholder="Name, email, phone or ID"
        onRefresh={onRefresh}
        refreshing={refreshing}
        canExport={shown.length > 0}
        onExport={() => downloadCsv(`form-${formId}-registrations.csv`, HEAD, shown.map(cells))}
        summary={shown.length === people.length ? plural(people.length, 'registration') : `${shown.length} of ${plural(people.length, 'registration')}`}
      >
        {payments.length > 1 && (
          <Select dots aria-label="Payment" value={payment} onChange={(event) => setPayment(event.target.value)}>
            <option value="">Any payment</option>
            {payments.map((item) => <option key={item} value={item}>{item[0] + item.slice(1).toLowerCase().replace(/_/g, ' ')}</option>)}
          </Select>
        )}
        <RowsSelect value={size} onChange={setSize} />
      </OrdersToolbar>
      <div className={`${card} overflow-hidden`}>
        {shown.length === 0 ? <EmptyState title={people.length ? 'No one matches' : 'No registrations yet'}>{people.length ? 'Change the search or the filter.' : 'Share the link, or add people yourself.'}</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr>{['Person', 'Contact', 'College', 'Payment', 'Registration', 'Registered on'].map((name) => <th key={name} className={th}>{name}</th>)}{actions.any && <th className={th}><span className="sr-only">Actions</span></th>}</tr></thead>
              <tbody className={rows}>
                {list.shown.map((row) => (
                  <tr key={row.registration_id}>
                    <td className={td}>
                      {profiles && row.user_id ? <PersonLink id={row.user_id}>{row.full_name}</PersonLink> : <span className="font-semibold">{row.full_name}</span>}
                      {row.type === 'team' && <span className="block text-xs text-ink-2">Team {row.team_name}</span>}
                      <span className="block font-mono text-xs text-ink-3">{row.anwesha_id}</span>
                    </td>
                    <td className={td}><span className="block">{row.email_id || '—'}</span><span className="block text-xs text-ink-3">{row.phone_number}</span></td>
                    <td className={td}><span className="block">{row.college_name || '—'}</span>{row.college_id_number && <span className="block text-xs text-ink-3">ID {row.college_id_number}</span>}</td>
                    <td className={td}><Status value={row.payment_status || 'PENDING'} /><span className="mt-0.5 block text-xs text-ink-3">{rupees(row.amount_paid)}</span></td>
                    <td className={td}><Status value={row.registration_status || 'PENDING'} /></td>
                    <td className={`${td} whitespace-nowrap`}>{dayTime(row.date_of_registration)}</td>
                    {actions.any && <td className={td}>{actions.buttons({ ...row, id: row.registration_id, has_account: !row.account_deleted }, { edit: row.type !== 'team' && !row.account_deleted })}</td>}
                  </tr>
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
