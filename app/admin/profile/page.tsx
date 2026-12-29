'use client';

import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCamera, FiEdit2, FiLock } from 'react-icons/fi';
import { useCaResource } from '@/hooks/useCaResource';
import { fetchProfilePhotoUrl, fetchUserProfile } from '@/lib/userService';
import { day } from '@/lib/format';
import { roleName } from '@/lib/roleNames';
import type { UserProfile } from '@/types/user';
import EditProfileDialog from '@/components/account/EditProfileDialog';
import PhotoDialog from '@/components/account/PhotoDialog';
import Badge, { words } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { ErrorState, PageSkeleton } from '@/components/ui/States';
import { card } from '@/components/ui/styles';

const loadProfile = async (): Promise<UserProfile> => {
  const res = await fetchUserProfile();
  if (!res.success || !res.data) throw new Error('Your profile could not be loaded.');
  return res.data;
};
const loadPhoto = async () => (await fetchProfilePhotoUrl()).url || '';

export default function ProfilePage() {
  const { data: profile, loading, error, reload } = useCaResource<UserProfile | null>('profile', loadProfile, null);
  const { data: photo, reload: reloadPhoto } = useCaResource('profile-photo', loadPhoto, '');
  const [editing, setEditing] = useState(false);
  const [source, setSource] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source); }, [source]);

  const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    if (chosen.type.startsWith('image/')) setSource(URL.createObjectURL(chosen));
    else toast.error('Choose a picture.');
  };

  if (!profile) return error ? <ErrorState message={error} onRetry={reload} /> : <PageSkeleton />;
  const college = profile.collage_name || profile.college_name;
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader title="My profile" onRefresh={() => { reload(); reloadPhoto(); }} refreshing={loading} actions={<><IconButton icon={FiLock} label="Change password" href="/admin/change-password" /><IconButton icon={FiEdit2} label="Edit profile" tone="primary" onClick={() => setEditing(true)} showLabel /></>} />
      <div className={`${card} flex items-center gap-4 p-4 sm:p-5`}>
        <div className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" className="h-20 w-20 rounded-full object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent-soft text-2xl font-semibold text-accent-ink">{profile.full_name?.[0]?.toUpperCase() || 'A'}</span>}
          <button type="button" onClick={() => file.current?.click()} aria-label="Change photo" data-tip="Change photo" className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-2 hover:text-ink"><FiCamera size={15} /></button>
          <input ref={file} type="file" accept="image/*" onChange={pick} className="hidden" />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold [overflow-wrap:anywhere]">{profile.full_name}</p>
          <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{profile.email_id}</p>
          <span className="mt-2 flex flex-wrap gap-1.5"><Badge tone="brand">{roleName(profile.role)}</Badge><Badge tone={profile.is_profile_completed ? 'good' : 'wait'}>{profile.is_profile_completed ? 'Profile complete' : 'Profile not complete'}</Badge></span>
        </div>
      </div>
      <Section title="Details">
        <Details
          items={[
            { label: 'Anwesha ID', value: profile.anwesha_id, copy: profile.anwesha_id },
            { label: 'Phone', value: profile.phone_number },
            { label: 'College', value: college },
            { label: 'Gender', value: words(profile.gender) },
            { label: 'Date of birth', value: profile.dob && day(profile.dob) },
            { label: 'Instagram', value: profile.instagram_id && `@${profile.instagram_id.replace(/^@/, '')}` },
          ]}
        />
      </Section>
      {editing && <EditProfileDialog profile={profile} onClose={() => setEditing(false)} onDone={() => { setEditing(false); reload(); }} />}
      {source && <PhotoDialog source={source} onClose={() => setSource('')} onDone={() => { setSource(''); reloadPhoto(); }} />}
    </div>
  );
}
