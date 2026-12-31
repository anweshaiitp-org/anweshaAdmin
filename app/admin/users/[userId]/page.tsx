'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { FiEdit2, FiLogOut, FiTrash2, FiUser } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { useGoBack } from '@/hooks/useGoBack';
import { deleteUser, fetchUserFullProfile } from '@/lib/userService';
import { roleName } from '@/lib/roleNames';
import { day, dayTime, errorText } from '@/lib/format';
import type { FullProfile, OwnRegistration } from '@/types/profile';
import type { PaymentRecord } from '@/types/payment';
import AccountSection from '@/components/userdetail/AccountSection';
import ActivitySections from '@/components/userdetail/ActivitySections';
import DocumentsSection from '@/components/userdetail/DocumentsSection';
import EditUserDialog from '@/components/userdetail/EditUserDialog';
import TicketSection from '@/components/userdetail/TicketSection';
import UserAccommodationSection from '@/components/userdetail/UserAccommodationSection';
import ExitUserModal from '@/components/users/ExitUserModal';
import BackLink from '@/components/ui/BackLink';
import Badge, { words } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { ErrorState, PageSkeleton } from '@/components/ui/States';
import { button, control, secondary } from '@/components/ui/styles';

const LIST = '/admin/users';
interface Data { profile: FullProfile; registrations?: { solo?: OwnRegistration[]; team?: OwnRegistration[] }; transactions?: PaymentRecord[] }

const gate = (status?: string, entered?: string, left?: string) =>
  status === 'INSIDE' ? <span className="flex flex-wrap items-center gap-2"><Badge tone="good">Inside</Badge>{entered && `since ${dayTime(entered)}`}</span>
    : status ? `Outside${left ? `, left ${dayTime(left)}` : ''}` : 'Not scanned yet';

export default function UserPage() {
  const userId = decodeURIComponent(useParams<{ userId: string }>().userId);
  const { user } = useAuth();
  const { can } = useAccess();
  const goBack = useGoBack(LIST);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchUserFullProfile<Data>(userId);
      if (!res.data?.profile) throw new Error('There is no user with this ID.');
      setData(res.data);
    } catch (err) {
      setError(errorText(err, 'The user could not be loaded.'));
    }
  }, [userId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  if (!data) return error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton />;
  const { profile } = data;
  const inside = profile.mainGate_status === 'INSIDE' || profile.festArena_status === 'INSIDE';

  const remove = async () => {
    setBusy(true);
    try {
      const { notes = [] } = await deleteUser(profile.user_id);
      toast.success('User deleted.');
      notes.forEach((note) => toast(note, { duration: 15000 }));
      goBack();
    } catch (err) {
      toast.error(errorText(err, 'The user could not be deleted.'));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={profile.full_name || profile.email_id}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            {profile.anwesha_id && <span className="font-mono">{profile.anwesha_id}</span>}
            <Badge tone={profile.role === 'USER' ? 'neutral' : 'brand'}>{roleName(profile.role)}</Badge>
            {profile.is_locked && <Badge tone="bad">Locked</Badge>}
          </span>
        }
        actions={
          <>
            <BackLink parent={LIST} />
            {inside && !profile.ticket_revoked_at && can(['gate:exit_user', 'gate:entry_exit']) && <IconButton icon={FiLogOut} label="Mark as left an event" onClick={() => setExiting(true)} />}
            {can('users:delete') && profile.user_id !== user?.id && <IconButton icon={FiTrash2} label="Delete user" tone="danger" onClick={() => setDeleting(true)} />}
            {can('users:write') && <IconButton icon={FiEdit2} label="Edit" tone="primary" onClick={() => setEditing(true)} showLabel />}
          </>
        }
      />

      <Section title="Profile">
        <div className="flex flex-col gap-5 sm:flex-row">
          {profile.profile_photo
            // eslint-disable-next-line @next/next/no-img-element -- a signed address that changes every time
            ? <img src={profile.profile_photo} alt="" className="h-24 w-24 shrink-0 rounded-lg border border-line object-cover" />
            : <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-3"><FiUser size={32} aria-hidden /></span>}
          <div className="min-w-0 flex-1">
            <Details
              items={[
                { label: 'Email', value: profile.email_id, copy: profile.email_id },
                { label: 'Phone', value: profile.phone_number || 'Not given', copy: profile.phone_number },
                { label: 'College', value: profile.college_name || 'Not given' },
                { label: 'Type', value: words(profile.user_type) || 'Not given' },
                { label: 'Gender', value: words(profile.gender) || 'Not given' },
                { label: 'Date of birth', value: day(profile.dob, 'Not given') },
                { label: 'Main gate', value: gate(profile.mainGate_status, profile.mainGate_entryTime, profile.mainGate_exitTime) },
                { label: 'Fest arena', value: gate(profile.festArena_status, profile.festArena_entryTime, profile.festArena_exitTime) },
                { label: 'Instagram', value: profile.instagram_id ? `@${profile.instagram_id.replace(/^@/, '')}` : 'Not given' },
                { label: 'Profile', value: profile.is_profile_completed ? 'Complete' : 'Not complete' },
              ]}
            />
          </div>
        </div>
      </Section>

      <AccountSection profile={profile} onChanged={() => void load()} />
      {can('tickets:read') && <TicketSection userId={profile.user_id} userName={profile.full_name} onChanged={() => void load()} />}
      <DocumentsSection profile={profile} onChanged={() => void load()} />
      <ActivitySections profile={profile} solo={data.registrations?.solo || []} team={data.registrations?.team || []} payments={data.transactions || []} onChanged={() => void load()} />
      {can('accommodation:requests:read') && <UserAccommodationSection userId={profile.user_id} anweshaId={profile.anwesha_id} />}

      {editing && <EditUserDialog profile={profile} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); void load(); }} />}
      {exiting && <ExitUserModal userId={profile.user_id} userName={profile.full_name} onClose={(exited) => { setExiting(false); if (exited) void load(); }} />}
      {deleting && (
        <Dialog
          title="Delete this user?"
          onClose={() => setDeleting(false)}
          busy={busy}
          footer={
            <>
              <button type="button" className={secondary} onClick={() => setDeleting(false)} disabled={busy}>Cancel</button>
              <button type="button" className={`${button} bg-rose-600 text-white hover:bg-rose-700`} onClick={() => void remove()} disabled={busy || typed !== 'DELETE'}>{busy ? 'Deleting' : 'Delete user'}</button>
            </>
          }
        >
          <p className="mb-4 text-sm text-ink-2"><span className="font-medium text-ink">{profile.full_name}</span> loses the account, all payments, all registrations, the pass and the bed. This cannot be undone.</p>
          <p className="mb-4 text-sm text-ink-2">Entries in forms stay, marked as cancelled. Orders that also cover other people stay too.</p>
          <Field title="Type DELETE to confirm" needed><input value={typed} onChange={(event) => setTyped(event.target.value)} className={`${control} w-full`} autoComplete="off" /></Field>
        </Dialog>
      )}
    </div>
  );
}
