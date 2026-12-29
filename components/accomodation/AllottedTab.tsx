'use client';

import React from 'react';
import { FiDownload, FiEdit2, FiPrinter, FiXCircle } from 'react-icons/fi';
import type { FestAccommodationRequest } from '@/types/accommodation';
import { usePaged } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import { words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import { EmptyState } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';
import { ContactCell, PaidBadge, PersonCell, useStayFilter } from './people';
import { exportToCSV, exportToPDF } from './utils/exportAllotted';

interface Props { requests: FestAccommodationRequest[]; onEdit?: (request: FestAccommodationRequest) => void; onTakeBack?: (request: FestAccommodationRequest) => void }

/** People who have a room. */
export default function AllottedTab({ requests, onEdit, onTakeBack }: Props) {
  const { fits, filters, size, key } = useStayFilter();
  const given = requests.filter((item) => item.allotted);
  const shown = given.filter((item) => fits(item.gender, item.full_name, item.anwesha_id, item.email_id, item.phone_number, item.college_name, item.room_number, item.room_address));
  const list = usePaged(shown, size, { key, name: 'given' });
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {filters('Name, room, ID or college')}
        <span className="flex items-center gap-2 text-sm text-ink-2 sm:ml-auto">
          <span className="mr-auto">{shown.length} of {given.length}</span>
          <IconButton icon={FiDownload} label="Download as CSV" onClick={() => exportToCSV(shown)} disabled={shown.length === 0} />
          <IconButton icon={FiPrinter} label="Download as PDF" onClick={() => void exportToPDF(shown)} disabled={shown.length === 0} />
        </span>
      </div>
      <div className={`${card} overflow-hidden`}>
        {shown.length === 0 ? <EmptyState title={given.length === 0 ? 'Nobody has a room yet' : 'Nobody matches'} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Person</th><th className={th}>Room</th><th className={th}>Contact</th><th className={th}>Gender</th><th className={th}>Payment</th>{(onEdit || onTakeBack) && <th className={th}><span className="sr-only">Actions</span></th>}</tr></thead>
              <tbody className={rows}>
                {list.shown.map((item) => (
                  <tr key={item.user_id} className="hover:bg-surface-2/60">
                    <td className={td}><PersonCell item={item} /></td>
                    <td className={td}><span className="font-medium">{item.room_number || item.room_id}</span><span className="block text-xs text-ink-3">{item.room_address}</span></td>
                    <td className={td}><ContactCell item={item} /></td>
                    <td className={td}>{words(item.gender)}</td>
                    <td className={td}><PaidBadge status={item.accommodation_status} /></td>
                    {(onEdit || onTakeBack) && (
                      <td className={td}>
                        <span className="flex justify-end">
                          {onEdit && <IconButton icon={FiEdit2} label="Change room" tone="plain" onClick={() => onEdit(item)} />}
                          {onTakeBack && <IconButton icon={FiXCircle} label="Take the room back" tone="danger" onClick={() => onTakeBack(item)} />}
                        </span>
                      </td>
                    )}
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
