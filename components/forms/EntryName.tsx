import React from 'react';
import Link from 'next/link';
import { useAccess } from '@/context/AccessContext';
import Badge from '@/components/ui/Badge';

interface Props {
  name: string;
  /** Missing while the person has no account yet, and after it was deleted. */
  userId?: string;
  deleted?: boolean;
}

/** The name of someone in a form. It opens their profile when they have an account and the viewer may see it. */
export default function EntryName({ name, userId, deleted }: Props) {
  const { can } = useAccess();
  if (deleted) return <><span className="font-semibold">{name}</span> <Badge>Account deleted</Badge></>;
  if (!userId || !can('users:details')) return <span className="font-semibold">{name}</span>;
  return <Link href={`/admin/users/${encodeURIComponent(userId)}`} className="font-semibold text-accent-ink hover:underline">{name}</Link>;
}
