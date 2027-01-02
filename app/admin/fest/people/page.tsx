'use client';

import React from 'react';
import type { FestPeople, FestPerson } from '@/types/fest';
import { useFestResource } from '@/hooks/useFestResource';
import { usePaged } from '@/hooks/usePaged';
import { useUrlState } from '@/hooks/useUrlState';
import { CHANNEL_LABELS } from '@/lib/festConstants';
import { fetchFestPeople } from '@/lib/festService';
import { day, plural } from '@/lib/format';
import { ContactCell, PaidBadge, PersonCell, useStayFilter } from '@/components/accomodation/people';
import BackLink from '@/components/ui/BackLink';
import ExportDropdown from '@/components/common/ExportDropdown';
import { IdCardStatus, words } from '@/components/ui/Badge';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import Tabs from '@/components/ui/Tabs';
import { card, rows, td, th, thead } from '@/components/ui/styles';

type View = 'all' | 'passes' | 'accommodation';

const inView = (person: FestPerson, view: View) =>
  view === 'all' || Boolean(view === 'passes' ? person.pass_status : person.accommodation_status);

const Held = ({ status }: { status: string | null }) => (status ? <PaidBadge status={status} /> : <span className="text-ink-3">No</span>);

/** 5 Feb, 6 Feb, 7 Feb */
const shortDay = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });
const datesOf = (days: FestPeople['fest_days']) =>
  days.filter((item) => Number.isFinite(Date.parse(item.opens_at))).sort((a, b) => a.day - b.day).map((item) => shortDay.format(new Date(item.opens_at))).join(', ');

/** Everybody with a pass or a stay. */
export default function FestPeoplePage() {
  const { data, error, loading, reload } = useFestResource(fetchFestPeople, true, 'The list could not be loaded.');
  const [tab, setTab] = useUrlState('tab', 'all');
  const view: View = tab === 'passes' || tab === 'accommodation' ? tab : 'all';
  const { fits, filters, size, key } = useStayFilter();

  const all = (data?.people || []).filter((person) => inView(person, view));
  const shown = all.filter((person) => fits(person.gender?.toUpperCase(), person.full_name, person.anwesha_id, person.email_id, person.phone_number, person.college_name, person.room_number));
  const passDates = datesOf(data?.fest_days || []);
  const list = usePaged(shown, size, { key: `${view}|${key}` });

  const table = () => {
    if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <TableSkeleton />;
    return (
      <div className="space-y-4">
        {error && <ErrorState message={error} onRetry={reload} compact />}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {filters('Name, ID, phone, email or college')}
          <span className="text-sm text-ink-2 sm:ml-auto">{shown.length === all.length ? plural(all.length, 'person', 'people') : `${shown.length} of ${all.length}`}</span>
        </div>
        <div className={`${card} overflow-hidden`}>
          {shown.length === 0 ? <EmptyState title={all.length === 0 ? 'Nobody yet' : 'Nobody matches'} /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={thead}><tr><th className={th}>Person</th><th className={th}>Contact</th><th className={th}>Gender</th><th className={th}>ID card</th><th className={th}>Pass</th><th className={th}>Accommodation</th><th className={th}>Booked from</th><th className={th}>Registered on</th></tr></thead>
                <tbody className={rows}>
                  {list.shown.map((person) => (
                    <tr key={person.user_id} className="hover:bg-surface-2/60">
                      <td className={td}><PersonCell item={{ ...person, full_name: person.full_name || 'Unknown' }} /></td>
                      <td className={td}><ContactCell item={person} /></td>
                      <td className={td}>{words(person.gender) || 'Not given'}</td>
                      <td className={td}><IdCardStatus value={person.id_card_status} /></td>
                      <td className={td}>
                        <Held status={person.pass_status} />
                        {person.pass_status && passDates && <span className="mt-1 block whitespace-nowrap text-xs text-ink-3">{passDates}</span>}
                      </td>
                      <td className={td}>
                        <Held status={person.accommodation_status} />
                        {person.accommodation_status && <span className="mt-1 block text-xs text-ink-3">{person.room_number ? `Room ${person.room_number}` : 'No room yet'}</span>}
                      </td>
                      <td className={td}>{person.source ? CHANNEL_LABELS[person.source] || person.source : '—'}</td>
                      <td className={`${td} whitespace-nowrap`}>{day(person.registered_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <Pager {...list.pager} />
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fest people"
        description="Everybody with a pass or accommodation, paid or pay later."
        onRefresh={reload}
        refreshing={loading}
        actions={<>
          <BackLink parent={view === 'accommodation' ? '/admin/accommodation' : '/admin/fest'} />
          {shown.length > 0 && <ExportDropdown
            label="Export this list"
            onExport={async (format) => (await import('@/lib/exportUtils')).exportFestPeople(shown, passDates, `anwesha_fest_${view}`, view === 'accommodation' ? 'People with accommodation' : view === 'passes' ? 'People with a pass' : 'Fest people', format)}
          />}
        </>}
      />
      <Tabs
        label="Fest people"
        value={view}
        onChange={setTab}
        items={[
          { value: 'all', label: 'Everyone', count: data?.counts.total },
          { value: 'passes', label: 'Have a pass', count: data?.counts.passes },
          { value: 'accommodation', label: 'Have accommodation', count: data?.counts.accommodation },
        ]}
      />
      {table()}
    </div>
  );
}
