'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { FiCopy, FiLogOut, FiMoreHorizontal, FiUser } from 'react-icons/fi';
import { User } from '@/types/users';
import { dayTime } from '@/lib/format';
import { roleName } from '@/lib/roleNames';
import Badge, { IdCardStatus, words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import Menu, { MenuItem, MenuLine } from '@/components/ui/Menu';
import { EmptyState, TableSkeleton } from '@/components/ui/States';
import { rows, td as cell, th as head, thead } from '@/components/ui/styles';

/** Many columns: a little closer together until the screen is wide. */
const td = `${cell} sm:px-3 2xl:px-4`;
const th = `${head} sm:px-3 2xl:px-4`;

interface UserTableProps {
  users: User[];
  selectedUserIds: string[];
  onSelectUser: (id: string) => void;
  onSelectAll: (checked: boolean) => void;
  isLoading: boolean;
  /** Opening a profile and selecting for an email each need their own permission. */
  canOpen: boolean;
  canSelect: boolean;
  onExitUser?: (user: User) => void;
}

const copyId = (id: string) => navigator.clipboard.writeText(id).then(() => toast.success('Anwesha ID copied.'), () => toast.error('The ID could not be copied.'));

const isInside = (user: User) => user.mainGate_status === 'INSIDE' || user.festArena_status === 'INSIDE';

export default function UserTable({ users, selectedUserIds, onSelectUser, onSelectAll, isLoading, canOpen, canSelect, onExitUser }: UserTableProps) {
  const router = useRouter();

  if (isLoading && users.length === 0) return <TableSkeleton />;
  if (users.length === 0) return <EmptyState title="No users match">Try a different search or clear the filters.</EmptyState>;

  return (
    <div className="overflow-x-auto" aria-busy={isLoading}>
      <table className={`w-full transition-opacity ${isLoading ? 'opacity-50' : ''}`}>
        <thead className={thead}>
          <tr>
            <th className={th}>
              <span className="flex items-center gap-3">
                {canSelect && <input type="checkbox" aria-label="Select everyone on this page" checked={selectedUserIds.length === users.length} onChange={(event) => onSelectAll(event.target.checked)} className="h-4 w-4" />}
                Name and role
              </span>
            </th>
            <th className={th}>College</th>
            <th className={th}>Registered</th>
            <th className={th}>Email</th>
            <th className={th}>Stay</th>
            <th className={th}>ID card</th>
            <th className={th}>Gate</th>
            <th className={th}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className={rows}>
          {users.map((user) => {
            const href = `/admin/users/${encodeURIComponent(user.id)}`;
            return (
              <tr key={user.id} onClick={canOpen ? () => router.push(href) : undefined} className={canOpen ? 'cursor-pointer hover:bg-surface-2/60' : ''}>
                <td className={td}>
                  <div className="flex items-start gap-3">
                    {canSelect && (
                      <input type="checkbox" aria-label={`Select ${user.full_name}`} checked={selectedUserIds.includes(user.id)} onClick={(event) => event.stopPropagation()} onChange={() => onSelectUser(user.id)} className="mt-1 h-4 w-4 shrink-0" />
                    )}
                    <div className="min-w-0 sm:min-w-48">
                      <span className="flex items-center gap-1.5">
                        {canOpen
                          ? <Link href={href} onClick={(event) => event.stopPropagation()} className="font-semibold hover:underline">{user.full_name || 'No name'}</Link>
                          : <span className="font-semibold">{user.full_name || 'No name'}</span>}
                        {user.is_locked && <Badge tone="bad">Locked</Badge>}
                      </span>
                      <span className="block text-xs text-ink-2 [overflow-wrap:anywhere]">{user.email_id}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        {user.anwesha_id && <span className="font-mono text-xs text-ink-3">{user.anwesha_id}</span>}
                        <Badge tone={user.role && user.role !== 'USER' ? 'brand' : 'neutral'}>{roleName(user.role)}</Badge>
                      </span>
                    </div>
                  </div>
                </td>
                <td className={td}><span className="line-clamp-2 max-w-56">{user.college_name || user.collage_name || <span className="text-ink-3">Not given</span>}</span></td>
                <td className={td}>
                  <span className="block sm:whitespace-nowrap">{dayTime(user.time_of_registration, 'Not recorded')}</span>
                  {/* Where a pass, a stay or an event was booked. Someone with only an account has none. */}
                  {user.registered_from && <span className="block text-xs text-ink-3">{user.registered_from.length ? `From ${user.registered_from.map(words).join(', ')}` : 'No booking yet'}</span>}
                </td>
                <td className={td}>
                  <Badge tone={user.is_email_verified ? 'good' : 'wait'}>{user.is_email_verified ? 'Verified' : 'Not verified'}</Badge>
                </td>
                <td className={td}>{user.has_accommodation === undefined ? '—' : user.has_accommodation ? 'Yes' : 'No'}</td>
                <td className={td}><IdCardStatus value={user.id_card_status} /></td>
                <td className={td} onClick={(event) => event.stopPropagation()}>
                  {user.ticket_revoked_at ? <Badge tone="bad">Ticket cancelled</Badge> : isInside(user) ? (
                    <Badge tone="good">Inside</Badge>) : <span className="text-ink-3">{user.mainGate_status || user.festArena_status ? 'Outside' : 'Not scanned'}</span>}
                </td>
                <td className={`${td} text-right`} onClick={(event) => event.stopPropagation()}>
                  {(canOpen || user.anwesha_id || (onExitUser && isInside(user))) && (
                    <Menu label={`Actions for ${user.full_name || 'this person'}`} trigger={<IconButton icon={FiMoreHorizontal} label="Actions" tone="plain" />}>
                      {canOpen && <MenuItem icon={FiUser} href={href}>Open profile</MenuItem>}
                      {user.anwesha_id && <MenuItem icon={FiCopy} onSelect={() => void copyId(user.anwesha_id || '')}>Copy Anwesha ID</MenuItem>}
                      {onExitUser && !user.ticket_revoked_at && isInside(user) && <><MenuLine /><MenuItem icon={FiLogOut} danger onSelect={() => onExitUser(user)}>Mark as out</MenuItem></>}
                    </Menu>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
