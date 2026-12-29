import React from 'react';
import type { AccommodationStats } from '@/types/accommodation';
import { count, plural } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { rows, td, th, thead } from '@/components/ui/styles';

export default function OverviewTab({ stats }: { stats: AccommodationStats }) {
  const waiting = stats.requests.unallotted_count ?? stats.requests.by_status?.REQUESTED ?? 0;
  const given = stats.requests.allotted_count ?? stats.rooms.current_occupancy;
  return (
    <div className="space-y-5">
      <Stats
        items={[
          { label: 'Beds', value: count(stats.rooms.total_capacity), note: plural(stats.rooms.active_rooms, 'open room') },
          { label: 'Given', value: count(given) },
          { label: 'Waiting for a room', value: count(waiting) },
          { label: 'Free after the waiting list', value: count(stats.rooms.available_capacity) },
        ]}
      />
      {!!stats.breakdown?.length && (
        <Section title="Beds by gender" flush>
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
