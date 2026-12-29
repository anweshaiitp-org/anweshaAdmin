import React, { useMemo } from 'react';
import { FiDownload } from 'react-icons/fi';
import type { AdminFestFormDetail, FestSoloRegistration } from '@/types/fest';
import type { Event } from '@/types/events';
import { ROWS, usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { downloadCsv } from '@/lib/festFormat';
import { words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import { EmptyState } from '@/components/ui/States';
import { StatusPill } from '@/components/fest/StatusPill';
import { festCard, festDivide, festMuted, festTableHead } from '@/components/fest/styles';

interface FestRegistrationsTabProps {
  formId: string;
  detail: AdminFestFormDetail;
  events: Event[];
}

export default function FestRegistrationsTab({ formId, detail, events }: FestRegistrationsTabProps) {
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

  const group = detail.form.form_type === 'GROUP';
  const teams = detail.registrations.teams;
  const [size, setSize] = useRows();
  const list = usePaged(teams, size, { name: 'teams', stay: true });

  const exportCsv = () =>
    downloadCsv(
      `form-${formId}-event-registrations.csv`,
      ['Type', 'Event', 'Event ID', 'Team', 'Anwesha ID', 'Name', 'Status / Size'],
      [
        ...detail.registrations.solo.map((entry) => ['Solo', eventName(entry.event_id), entry.event_id, '', entry.anwesha_id, memberByAnweshaId.get(entry.anwesha_id)?.full_name || '', entry.status]),
        ...teams.map((team) => ['Team', eventName(team.event_id), team.event_id, team.team_name, team.leader_anwesha_id || '', memberByAnweshaId.get(team.leader_anwesha_id || '')?.full_name || '', team.size])
      ]
    );

  if (!detail.registrations.solo.length && !teams.length) {
    return <div className={festCard()}><EmptyState title="No event entries yet">{group ? 'Members enter the event of this form when they fill it in.' : 'The leader enters members into events on the website.'}</EmptyState></div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end"><IconButton icon={FiDownload} label="Download as CSV" onClick={exportCsv} /></div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Solo events ({detail.registrations.solo.length})</h3>
        {soloByEvent.length === 0 ? (
          <p className={`text-sm ${festMuted()}`}>None.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {soloByEvent.map(([eventId, entries]) => (
              <div key={eventId} className={`p-4 ${festCard()}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm font-semibold truncate">{eventName(eventId)}</p>
                  <span className="text-xs font-semibold text-ink-2">{entries.length}</span>
                </div>
                <ul className={`text-xs ${festDivide()}`}>
                  {entries.map((entry) => (
                    <li key={`${entry.event_id}-${entry.user_id}`} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="min-w-0 truncate">
                        <span className="font-mono text-ink-2">{entry.anwesha_id}</span>
                        <span className={festMuted()}> {memberByAnweshaId.get(entry.anwesha_id)?.full_name || 'Unknown member'}</span>
                      </span>
                      <StatusPill tone={entry.status === 'CONFIRMED' ? 'emerald' : 'amber'} label={words(entry.status)} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Teams ({teams.length})</h3>
          {teams.length > ROWS[0] && <RowsSelect value={size} onChange={setSize} />}
        </div>
        {teams.length === 0 ? (
          <p className={`text-sm ${festMuted()}`}>None.</p>
        ) : (
          <div className={`overflow-hidden ${festCard()}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className={festTableHead()}>
                  <tr>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-4">Event</th>
                    {!group && <th className="py-3 px-4">Leader</th>}
                    <th className="py-3 px-4 text-right">Size</th>
                  </tr>
                </thead>
                <tbody className={festDivide()}>
                  {list.shown.map((team) => (
                    <tr key={team.team_id}>
                      <td className="py-3 px-4 font-semibold">{team.team_name}</td>
                      <td className="py-3 px-4">{eventName(team.event_id)}</td>
                      {!group && (
                        <td className="py-3 px-4 text-xs">
                          <span className="font-mono text-ink-2">{team.leader_anwesha_id}</span>
                          <span className={festMuted()}> {memberByAnweshaId.get(team.leader_anwesha_id || '')?.full_name || 'Unknown'}</span>
                        </td>
                      )}
                      <td className="py-3 px-4 text-right tabular-nums">{team.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <Pager {...list.pager} />
      </section>
    </div>
  );
}
