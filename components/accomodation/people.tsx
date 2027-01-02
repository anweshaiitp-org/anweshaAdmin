'use client';

import React from 'react';
import { useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { useUrlState } from '@/hooks/useUrlState';
import type { FestAccommodationRequest } from '@/types/accommodation';
import Badge from '@/components/ui/Badge';
import SearchField from '@/components/ui/SearchField';
import Select from '@/components/ui/Select';
import PersonLink from '@/components/users/PersonLink';

/** Search and gender, shared by the lists of this page. */
export function useStayFilter() {
  const [search, setSearch] = useUrlState('q', '');
  const [gender, setGender] = useUrlState('gender', 'ALL');
  const [size, setSize] = useRows();
  const text = search.trim().toLowerCase();
  const fits = (itemGender: string | undefined, ...values: (string | null | undefined)[]) =>
    (gender === 'ALL' || itemGender === gender) && (!text || values.some((value) => (value || '').toLowerCase().includes(text)));
  const filters = (placeholder: string) => (
    <>
      <SearchField value={search} onChange={setSearch} placeholder={placeholder} className="sm:max-w-xs" />
      <Select aria-label="Gender" value={gender} onChange={(event) => setGender(event.target.value)}>
        <option value="ALL">Any gender</option><option value="MALE">Male</option><option value="FEMALE">Female</option>
      </Select>
      <RowsSelect value={size} onChange={setSize} />
    </>
  );
  return { fits, filters, size, key: `${text}|${gender}` };
}

type Person = Pick<FestAccommodationRequest, 'user_id' | 'anwesha_id' | 'full_name' | 'email_id' | 'phone_number' | 'college_name'>;

export function PersonCell({ item }: { item: Person }) {
  const { can } = useAccess();
  return (
    <>
      {can('users:details') ? <PersonLink id={item.user_id}>{item.full_name}</PersonLink> : <span className="font-semibold">{item.full_name}</span>}
      <span className="block font-mono text-xs text-ink-3">{item.anwesha_id}</span>
    </>
  );
}

export function ContactCell({ item }: { item: Person }) {
  return <>{item.phone_number || item.email_id}<span className="block max-w-60 truncate text-xs text-ink-3">{item.college_name}</span></>;
}

export const PaidBadge = ({ status }: { status: string }) => (status === 'ACTIVE' ? <Badge tone="good">Paid</Badge> : <Badge tone="wait">Pays later</Badge>);
