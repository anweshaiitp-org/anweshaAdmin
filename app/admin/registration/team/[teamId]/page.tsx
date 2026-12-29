'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAccess } from '@/context/AccessContext';
import { useGoBack } from '@/hooks/useGoBack';
import { adminDeleteRegistration, fetchTeamDetails } from '@/lib/registrationService';
import { day, dayTime, errorText } from '@/lib/format';
import type { TeamDetailsResponse } from '@/types/registration';
import EditRegistrationModal from '@/components/registration/EditRegistrationModal';
import BackLink from '@/components/ui/BackLink';
import Badge, { IdCardStatus, Status } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import Stats from '@/components/ui/Stat';
import { ErrorState, PageSkeleton } from '@/components/ui/States';
import { useConfirm } from '@/components/ui/useConfirm';
import { rows, td, th, thead } from '@/components/ui/styles';

const LIST = '/admin/registration/events';
type Member = TeamDetailsResponse['team']['members'][number] & { user_id?: string; id_card_status?: string };

export default function TeamPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { can } = useAccess();
  const goBack = useGoBack(LIST);
  const [team, setTeam] = useState<TeamDetailsResponse['team'] | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchTeamDetails(decodeURIComponent(teamId));
      if (!res?.team) throw new Error('There is no team with this ID.');
      setTeam(res.team);
    } catch (err) {
      setError(errorText(err, 'The team could not be loaded.'));
    }
  }, [teamId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const remove = async () => {
    if (!team) return;
    const yes = await confirm({ title: 'Delete this team?', body: <><span className="font-medium text-ink">{team.team_name}</span> and all its members will be removed from the event. This cannot be undone.</>, action: 'Delete' });
    if (!yes) return;
    setDeleting(true);
    try {
      await adminDeleteRegistration({ type: 'team', team_id: team.team_id });
      toast.success('Team deleted.');
      goBack();
    } catch (err) {
      toast.error(errorText(err, 'The team could not be deleted.'));
      setDeleting(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!team) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={team.team_name}
        description={<><span className="font-mono">{team.team_id}</span>{team.event_name && <>, <Link href={`${LIST}?eventId=${encodeURIComponent(team.event_id)}`} className="hover:underline">{team.event_name}</Link></>}</>}
        actions={
          <>
            <BackLink parent={LIST} />
            {can('registrations:write') && <IconButton icon={FiEdit2} label="Edit team" onClick={() => setEditing(true)} />}
            {can('registrations:delete') && <IconButton icon={FiTrash2} label="Delete team" tone="danger" onClick={() => void remove()} disabled={deleting} />}
          </>
        }
      />
      <Stats
        items={[
          { label: 'Payment', value: <Status value={team.payment_status} /> },
          { label: 'Registration', value: <Status value={team.registration_status} /> },
          { label: 'Members', value: team.member_count ?? team.members.length },
          { label: 'Leader', value: <span className="font-mono text-base">{team.leader_anwesha_id || '—'}</span> },
          { label: 'Registered', value: <span className="text-base">{day(team.date_of_registration)}</span> },
        ]}
      />
      <Section title="Members" flush>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={thead}><tr><th className={th}>Name</th><th className={th}>Contact</th><th className={th}>ID card</th><th className={th}>Attended</th><th className={th}>Left the event</th></tr></thead>
            <tbody className={rows}>
              {(team.members as Member[]).map((member) => (
                <tr key={member.registration_id || member.anwesha_id}>
                  <td className={td}>
                    <span className="flex items-center gap-2">
                      {can('users:details')
                        ? <Link href={`/admin/users/${encodeURIComponent(member.user_id || member.anwesha_id)}`} className="font-semibold hover:underline">{member.full_name}</Link>
                        : <span className="font-semibold">{member.full_name}</span>}
                      {member.role === 'LEADER' && <Badge tone="brand">Leader</Badge>}
                    </span>
                    <span className="font-mono text-xs text-ink-3">{member.anwesha_id}</span>
                  </td>
                  <td className={td}><span className="block break-all">{member.email_id}</span><span className="block text-xs text-ink-3">{member.phone_number}</span></td>
                  <td className={td}><IdCardStatus value={member.id_card_status} /></td>
                  <td className={td}>{member.has_attended ? <Badge tone="good">Yes</Badge> : <Badge>No</Badge>}</td>
                  <td className={td}>{dayTime(member.exited_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      {editing && <EditRegistrationModal registration={{ ...team, registration_type: 'team' }} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); void load(); }} />}
      {confirmDialog}
    </div>
  );
}
