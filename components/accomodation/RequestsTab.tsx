'use client';

import React from 'react';
import { FiUserPlus } from 'react-icons/fi';
import type { FestAccommodationRequest } from '@/types/accommodation';
import { usePaged } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import { CHANNEL_LABELS } from '@/lib/festConstants';
import { day } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import { EmptyState } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';
import { ContactCell, PaidBadge, PersonCell, useStayFilter } from './people';

/** People who wait for a room. */
export default function RequestsTab({ requests, onAllot }: { requests: FestAccommodationRequest[]; onAllot?: (request: FestAccommodationRequest) => void }) {
  const { fits, filters, size, key } = useStayFilter();
  const waiting = requests.filter((item) => !item.allotted);
  const shown = waiting.filter((item) => fits(item.gender, item.full_name, item.anwesha_id, item.email_id, item.phone_number, item.college_name, item.order_id, item.form_id));
  const list = usePaged(shown, size, { key, name: 'waiting' });
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">{filters('Name, ID, email or college')}<span className="text-sm text-ink-2 sm:ml-auto">{shown.length} of {waiting.length}</span></div>
      <div className={`${card} overflow-hidden`}>
        {shown.length === 0 ? <EmptyState title={waiting.length === 0 ? 'Everyone has a room' : 'Nobody matches'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Person</th><th className={th}>Contact</th><th className={th}>Gender</th><th className={th}>Booked from</th><th className={th}>Payment</th><th className={th}>Asked on</th>{onAllot && <th className={th}><span className="sr-only">Actions</span></th>}</tr></thead>
              <tbody className={rows}>
                {list.shown.map((item) => (
                  <tr key={item.user_id} className="hover:bg-surface-2/60">
                    <td className={td}><PersonCell item={item} /></td>
                    <td className={td}><ContactCell item={item} /></td>
                    <td className={td}>{words(item.gender) || 'Not given'}</td>
                    <td className={td}>{CHANNEL_LABELS[item.source] || item.source}</td>
                    <td className={td}><PaidBadge status={item.accommodation_status} /></td>
                    <td className={`${td} whitespace-nowrap`}>{day(item.created_at)}</td>
                    {onAllot && <td className={`${td} text-right`}><IconButton icon={FiUserPlus} label="Give a room" tone="plain" onClick={() => onAllot(item)} /></td>}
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
}
