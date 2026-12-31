'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HoverCard } from 'radix-ui';
import Badge, { IdCardStatus } from '@/components/ui/Badge';
import { popup } from '@/components/ui/styles';
import { roleName } from '@/lib/roleNames';
import { fetchUserFullProfile } from '@/lib/userService';
import type { FullProfile } from '@/types/profile';

/** Only what the card shows is kept: a profile also holds ID documents. */
type Person = Pick<FullProfile, 'full_name' | 'anwesha_id' | 'email_id' | 'phone_number' | 'college_name' | 'role' | 'id_card_status' | 'is_locked' | 'mainGate_status' | 'festArena_status'>;

const FRESH_MS = 60_000;
const seen = new Map<string, { at: number; person: Promise<Person> }>();

const load = (id: string): Promise<Person> => {
  const known = seen.get(id);
  if (known && Date.now() - known.at < FRESH_MS) return known.person;
  const person = fetchUserFullProfile<{ profile?: FullProfile }>(id).then(({ data }): Person => {
    const profile = data?.profile;
    if (!profile) throw new Error('No such person');
    return {
      full_name: profile.full_name, anwesha_id: profile.anwesha_id, email_id: profile.email_id, phone_number: profile.phone_number, college_name: profile.college_name,
      role: profile.role, id_card_status: profile.id_card_status, is_locked: profile.is_locked, mainGate_status: profile.mainGate_status, festArena_status: profile.festArena_status,
    };
  });
  seen.set(id, { at: Date.now(), person });
  person.catch(() => seen.delete(id));
  return person;
};

/** The name of a person, leading to the profile. Resting the mouse on it shows who it is. Only for people who may open profiles. */
export default function PersonLink({ id, children, className = 'font-semibold hover:underline' }: { id: string; children: React.ReactNode; className?: string }) {
  const [person, setPerson] = useState<Person | null>(null);
  const [failed, setFailed] = useState(false);
  const onOpen = (open: boolean) => {
    if (!open) return;
    setFailed(false);
    load(id).then(setPerson, () => setFailed(true));
  };
  const inside = person?.mainGate_status === 'INSIDE' || person?.festArena_status === 'INSIDE';

  return (
    <HoverCard.Root openDelay={450} closeDelay={120} onOpenChange={onOpen}>
      <HoverCard.Trigger asChild><Link href={`/admin/users/${encodeURIComponent(id)}`} className={className}>{children}</Link></HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content align="start" sideOffset={6} collisionPadding={8} onClick={(event) => event.stopPropagation()} className={`${popup} w-72 p-3.5`}>
          {person ? (
            <>
              <div className="flex items-center gap-3">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink">{(person.full_name || '?').trim()[0]?.toUpperCase()}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{person.full_name || 'No name'}</span>
                  <span className="block truncate font-mono text-xs text-ink-3">{person.anwesha_id || 'No Anwesha ID'}</span>
                </span>
              </div>
              <div className="mt-3 space-y-1 text-xs text-ink-2 [overflow-wrap:anywhere]">
                {person.college_name && <p>{person.college_name}</p>}
                <p>{person.email_id}</p>
                {person.phone_number && <p>{person.phone_number}</p>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone={person.role && person.role !== 'USER' ? 'brand' : 'neutral'}>{roleName(person.role)}</Badge>
                <IdCardStatus value={person.id_card_status} />
                {inside && <Badge tone="good">Inside</Badge>}
                {person.is_locked && <Badge tone="bad">Locked</Badge>}
              </div>
            </>
          ) : failed ? <p className="text-sm text-ink-2">The details could not be loaded.</p> : (
            <div aria-busy="true" aria-label="Loading" className="space-y-2.5"><div className="skeleton h-9 w-40" /><div className="skeleton h-3 w-full" /><div className="skeleton h-3 w-2/3" /></div>
          )}
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
