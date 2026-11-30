import React, { useMemo } from 'react';
import { FiAward, FiUser, FiUsers } from 'react-icons/fi';
import type { AdminFestFormDetail, FestSoloRegistration } from '@/types/fest';
import type { Event } from '@/types/events';
import { downloadCsv } from '@/lib/festFormat';
import { StatusPill } from '@/components/fest/StatusPill';
import { festCard, festDivide, festGhostButton, festMuted, festTableHead } from '@/components/fest/styles';

interface FestRegistrationsTabProps {
  formId: string;
  detail: AdminFestFormDetail;
  events: Event[];
  dark: boolean;
}

export default function FestRegistrationsTab({ formId, detail, events, dark }: FestRegistrationsTabProps) {
  const eventName = useMemo(() => {
    const names = new Map(events.map((event) => [event.id, event.name]));
    return (id: string) => names.get(id) || id;
  }, [events]);

  const memberByAnweshaId = useMemo(
    () => new Map(detail.members.filter((member) => member.anwesha_id).map((member) => [member.anwesha_id as string, member])),
    [detail.members]
  );

  const soloByEvent = useMemo(() => {
    const groups = new Map<string, FestSoloRegistration[]>();
    for (const entry of detail.registrations.solo) {
      groups.set(entry.event_id, [...(groups.get(entry.event_id) || []), entry]);
    }
    return Array.from(groups.entries()).sort((a, b) => eventName(a[0]).localeCompare(eventName(b[0])));
  }, [detail.registrations.solo, eventName]);

  const teams = detail.registrations.teams;

  const exportCsv = () =>
    downloadCsv(
      `form-${formId}-event-registrations.csv`,
      ['Type', 'Event', 'Event ID', 'Team', 'Anwesha ID', 'Name', 'Status / Size'],
      [
        ...detail.registrations.solo.map((entry) => ['Solo', eventName(entry.event_id), entry.event_id, '', entry.anwesha_id, memberByAnweshaId.get(entry.anwesha_id)?.full_name || '', entry.status]),
        ...teams.map((team) => ['Team', eventName(team.event_id), team.event_id, team.team_name, team.leader_anwesha_id, memberByAnweshaId.get(team.leader_anwesha_id)?.full_name || '', team.size])
      ]
    );

  if (!detail.registrations.solo.length && !teams.length) {
    return (
      <div className={`p-12 text-center text-gray-400 ${festCard(dark)}`}>
        <FiAward className="mx-auto mb-3 text-gray-500" size={32} />
        <p className="text-base font-semibold">No event registrations yet</p>
        <p className="text-xs mt-1 text-gray-500">
          {detail.form.form_type === 'GROUP' ? 'Solo members are registered automatically after payment; teams are formed by the leader.' : 'The leader enters registered members into events from the portal.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button type="button" onClick={exportCsv} className={festGhostButton(dark)}>
          Export CSV
        </button>
      </div>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold"><FiUser size={14} className="text-violet-500" /> Solo registrations ({detail.registrations.solo.length})</h3>
        {soloByEvent.length === 0 ? (
          <p className={`text-sm ${festMuted(dark)}`}>None.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {soloByEvent.map(([eventId, entries]) => (
              <div key={eventId} className={`p-4 ${festCard(dark)}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm font-bold truncate">{eventName(eventId)}</p>
                  <span className="text-xs font-semibold text-violet-500">{entries.length}</span>
                </div>
                <ul className={`text-xs ${festDivide(dark)}`}>
                  {entries.map((entry) => (
                    <li key={`${entry.event_id}-${entry.user_id}`} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="min-w-0 truncate">
                        <span className="font-mono text-violet-500">{entry.anwesha_id}</span>
                        <span className={festMuted(dark)}> · {memberByAnweshaId.get(entry.anwesha_id)?.full_name || 'Unknown member'}</span>
                      </span>
                      <StatusPill tone={entry.status === 'CONFIRMED' ? 'emerald' : 'amber'} label={entry.status} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold"><FiUsers size={14} className="text-violet-500" /> Teams ({teams.length})</h3>
        {teams.length === 0 ? (
          <p className={`text-sm ${festMuted(dark)}`}>None.</p>
        ) : (
          <div className={`overflow-hidden ${festCard(dark)}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className={festTableHead(dark)}>
                  <tr>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Leader</th>
                    <th className="py-3 px-4 text-right">Size</th>
                  </tr>
                </thead>
                <tbody className={festDivide(dark)}>
                  {teams.map((team) => (
                    <tr key={team.team_id}>
                      <td className="py-3 px-4 font-semibold">{team.team_name}</td>
                      <td className="py-3 px-4">{eventName(team.event_id)}</td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-mono text-violet-500">{team.leader_anwesha_id}</span>
                        <span className={festMuted(dark)}> · {memberByAnweshaId.get(team.leader_anwesha_id)?.full_name || 'Unknown'}</span>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">{team.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
