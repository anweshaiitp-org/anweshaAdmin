import React from 'react';
import { FiCheckCircle, FiClock, FiHome, FiKey } from 'react-icons/fi';
import type { AccommodationBreakdownItem, AccommodationStats } from '@/types/accommodation';
import { count, plural } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { totalOf, type Slice } from '@/components/ui/chart';
import { Legend, PartsBar } from '@/components/ui/SplitBar';
import { rows, td, th, thead } from '@/components/ui/styles';

const partsOf = (item: AccommodationBreakdownItem): Slice[] => [
  { key: 'given', label: 'Given', value: item.allotted || 0, color: 'c1' },
  { key: 'waiting', label: 'Waiting', value: item.unallotted_requests || 0, color: 'wait' },
  { key: 'checkout', label: 'In checkout', value: item.pending_checkout || 0, color: 'c5' },
  { key: 'free', label: 'Free', value: Math.max(0, item.available || 0), color: 'rest' },
];

export default function OverviewTab({ stats }: { stats: AccommodationStats }) {
  const waiting = stats.requests.unallotted_count ?? stats.requests.by_status?.REQUESTED ?? 0;
  const given = stats.requests.allotted_count ?? stats.rooms.current_occupancy;
  const longest = Math.max(1, ...(stats.breakdown || []).map((item) => totalOf(partsOf(item))));
  return (
    <div className="space-y-5">
      <Stats
        items={[
          { label: 'Beds', value: count(stats.rooms.total_capacity), note: plural(stats.rooms.active_rooms, 'open room'), icon: FiHome },
          { label: 'Given', value: count(given), icon: FiKey },
          { label: 'Waiting for a room', value: count(waiting), icon: FiClock },
          { label: 'Free after the waiting list', value: count(stats.rooms.available_capacity), icon: FiCheckCircle },
        ]}
      />
      {!!stats.breakdown?.length && (
        <Section title="Beds by gender" flush>
          <div className="space-y-4 border-b border-line p-5">
            {stats.breakdown.map((item) => (
              <div key={item.gender}>
                <p className="mb-1.5 text-sm font-medium">{words(item.gender)}</p>
                <PartsBar slices={partsOf(item)} max={longest} label={`Beds, ${words(item.gender)}`} />
              </div>
            ))}
            <Legend slices={partsOf(stats.breakdown[0])} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={thead}><tr><th className={th}>Gender</th><th className={th}>Rooms</th><th className={th}>Beds</th><th className={th}>Given</th><th className={th}>Waiting</th><th className={th}>Free</th></tr></thead>
              <tbody className={rows}>
                {stats.breakdown.map((item) => (
                  <tr key={item.gender}>
                    <td className={`${td} font-medium`}>{words(item.gender)}</td><td className={td}>{item.rooms}</td><td className={td}>{item.capacity}</td><td className={td}>{item.allotted}</td><td className={td}>{item.unallotted_requests}</td>
                    <td className={`${td} font-semibold ${item.available <= 0 && item.capacity > 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{item.available}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
