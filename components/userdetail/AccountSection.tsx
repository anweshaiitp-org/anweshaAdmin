'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { FcGoogle } from 'react-icons/fc';
import { FiCheck, FiEye, FiEyeOff, FiLock, FiUnlock } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { updateUser } from '@/lib/userService';
import { dayTime, errorText } from '@/lib/format';
import type { FullProfile } from '@/types/profile';
import Badge from '@/components/ui/Badge';
import Details, { CopyButton } from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';
import { useConfirm } from '@/components/ui/useConfirm';

/** Hidden until asked for. The backend sends the value to Super Admins only. */
function Hidden({ name, value, set }: { name: string; value?: string | null; set?: boolean }) {
  const [shown, setShown] = useState(false);
  // An older backend sends neither the value nor whether there is one
  if (!value) return set === undefined ? <span className="text-ink-3">Not sent by the backend</span> : <Badge tone={set ? 'good' : 'neutral'}>{set ? 'Set' : 'Not set'}</Badge>;
  const label = shown ? `Hide the ${name}` : `Show the ${name}`;
  return (
    <>
      <span className="min-w-0 break-all font-mono text-xs">{shown ? value : '•'.repeat(16)}</span>
      <button type="button" onClick={() => setShown(!shown)} aria-label={label} data-tip={label} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
        {shown ? <FiEyeOff size={14} /> : <FiEye size={14} />}
      </button>
      {shown && <CopyButton value={value} label={`Copy the ${name}`} />}
    </>
  );
}

/** Accounts from before Google sign-in have no list of ways to sign in: they use a password. */
function SignIn({ profile }: { profile: FullProfile }) {
  const providers = profile.auth_providers || [];
  if (!providers.includes('GOOGLE') && !profile.google_id) return <>Email and password</>;
  return <span className="inline-flex items-center gap-1.5"><FcGoogle size={18} aria-hidden />{providers.includes('PASSWORD') ? 'Google, or email and password' : 'Google'}</span>;
}

export default function AccountSection({ profile, onChanged }: { profile: FullProfile; onChanged: () => void }) {
  const { user } = useAuth();
  const { can } = useAccess();
  const [busy, setBusy] = useState(false);
  const [confirm, dialog] = useConfirm();
  const mayEdit = can('users:write');
  const locked = Boolean(profile.is_locked);
  const verified = Boolean(profile.is_email_verified);
  const requested = profile.accommodation_requested ?? profile.accommodation_selected;

  const save = async (change: { is_locked?: boolean; is_email_verified?: boolean }, done: string) => {
    setBusy(true);
    try {
      await updateUser(profile.user_id, change);
      toast.success(done);
      onChanged();
    } catch (err) {
      toast.error(errorText(err, 'The account could not be changed.'));
    } finally {
      setBusy(false);
    }
  };
  const toggleLock = async () => {
    const yes = await confirm(locked
      ? { title: 'Unlock this account?', body: `${profile.full_name} can sign in again.`, action: 'Unlock', safe: true }
      : { title: 'Lock this account?', body: `${profile.full_name} cannot sign in until it is unlocked.`, action: 'Lock account' });
    if (yes) await save({ is_locked: !locked }, locked ? 'Account unlocked.' : 'Account locked.');
  };
  const verify = async () => {
    if (await confirm({ title: 'Mark the email as verified?', body: `Do this only if you are sure that ${profile.email_id} belongs to ${profile.full_name}.`, action: 'Mark as verified', safe: true })) {
      await save({ is_email_verified: true }, 'Email marked as verified.');
    }
  };

  return (
    <Section title="Account and security">
      <Details
        items={[
          { label: 'Signs in with', value: <SignIn profile={profile} /> },
          {
            label: 'Email verified',
            value: <><Badge tone={verified ? 'good' : 'wait'}>{verified ? 'Verified' : 'Not verified'}</Badge>{mayEdit && !verified && <IconButton icon={FiCheck} label="Mark as verified" tone="plain" disabled={busy} onClick={() => void verify()} />}</>,
          },
          {
            label: 'Account',
            value: <><Badge tone={locked ? 'bad' : 'good'}>{locked ? 'Locked' : 'Open'}</Badge>{mayEdit && profile.user_id !== user?.id && <IconButton icon={locked ? FiUnlock : FiLock} label={locked ? 'Unlock account' : 'Lock account'} tone={locked ? 'plain' : 'danger'} disabled={busy} onClick={() => void toggleLock()} />}</>,
          },
          { label: 'Accommodation', value: <Badge tone={requested ? 'brand' : 'neutral'}>{requested ? 'Requested' : 'Not requested'}</Badge> },
          { label: 'Registered on', value: dayTime(profile.time_of_registration, 'Not recorded') },
          { label: 'Ticket signature', value: <Hidden name="signature" value={profile.signature} set={profile.has_signature} /> },
          { label: 'Secret key', value: <Hidden name="secret key" value={profile.secret} set={profile.has_secret} /> },
        ]}
      />
      {dialog}
    </Section>
  );
}
