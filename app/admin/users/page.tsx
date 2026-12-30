'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiSend, FiUserPlus, FiX } from 'react-icons/fi';
import { toast } from 'sonner';
import { useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useAccess } from '@/context/AccessContext';
import { User } from '@/types/users';
import { fetchUserPage, sendBroadcastEmail } from '@/lib/userService';
import { exportAllUsers } from '@/lib/exportUtils';
import { STAFF_ROLES } from '@/lib/roleNames';
import { useCursorTrail, useUrlState } from '@/hooks/useUrlState';
import { useDebounced } from '@/hooks/useDebounced';
import UserTable from '@/components/users/UserTable';
import ExitUserModal from '@/components/users/ExitUserModal';
import BroadcastModal from '@/components/users/BroadcastModal';
import ExportDropdown from '@/components/common/ExportDropdown';
import PageHeader from '@/components/ui/PageHeader';
import IconButton from '@/components/ui/IconButton';
import SearchField from '@/components/ui/SearchField';
import Pager from '@/components/ui/Pager';
import { ErrorState } from '@/components/ui/States';
import { card, control } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

export default function UsersPage() {
  const { can } = useAccess();

  const [search, setSearch] = useUrlState('q', '');
  const [role, setRole] = useUrlState('role', '');
  const [college, setCollege] = useUrlState('college', '');
  const [limit, setLimit] = useRows();
  const [page, setPage] = useUrlState('page', 1);
  const [trail, setTrail] = useCursorTrail('users', page - 1);

  const [users, setUsers] = useState<User[]>([]);
  const [nextKey, setNextKey] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [exitTarget, setExitTarget] = useState<User | null>(null);
  const [reloads, setReloads] = useState(0);

  const query = useDebounced(search.trim());
  const collegeQuery = useDebounced(college.trim());
  const cursor = trail[page - 1];
  const latest = useRef(0);

  useEffect(() => {
    const id = ++latest.current;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchUserPage({ limit, lastKey: cursor, search: query || undefined, role: role || undefined, college: collegeQuery || undefined });
        if (id !== latest.current) return;
        setUsers(res.users || []);
        setNextKey(res.pagination?.nextLastKey || undefined);
      } catch (err) {
        if (id !== latest.current) return;
        setUsers([]);
        setNextKey(undefined);
        setError(err instanceof Error ? err.message : 'The users could not be loaded.');
      } finally {
        if (id === latest.current) setLoading(false);
      }
    };
    void load();
  }, [query, role, collegeQuery, limit, cursor, reloads]);

  const reload = useCallback(() => setReloads((value) => value + 1), []);

  /** A new filter starts from the first page. */
  const filter = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
    setTrail([undefined]);
    setSelectedIds([]);
  };

  const goTo = (next: number) => {
    if (next > page) {
      if (!nextKey) return;
      setTrail([...trail.slice(0, page), nextKey]);
    }
    setPage(next);
    setSelectedIds([]);
    window.scrollTo({ top: 0 });
  };

  const sendBroadcast = async (subject: string, body: string) => {
    const ids = users.filter((user) => selectedIds.includes(user.id)).flatMap((user) => (user.anwesha_id ? [user.anwesha_id] : []));
    if (ids.length === 0) {
      toast.error('None of the selected people has an Anwesha ID.');
      return;
    }
    try {
      await sendBroadcastEmail(ids, subject, body);
      toast.success(`Email sent to ${ids.length} ${ids.length === 1 ? 'person' : 'people'}.`);
      setSelectedIds([]);
      setBroadcastOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The email could not be sent.');
    }
  };

  const filtered = Boolean(search || role || college);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users"
        onRefresh={reload}
        refreshing={loading}
        actions={
          <>
            <ExportDropdown label="Export all users" onExport={exportAllUsers} />
            {can('users:invite') && <IconButton icon={FiUserPlus} label="Invite staff" tone="primary" href="/admin/users/invite" showLabel />}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <SearchField value={search} onChange={filter(setSearch)} placeholder="Search name, email, phone or Anwesha ID" className="col-span-2 sm:max-w-sm sm:flex-1" />
        <Select aria-label="Role" value={role} onChange={(event) => filter(setRole)(event.target.value)}>
          <option value="">All roles</option>
          <option value="USER">Participants</option>
          {STAFF_ROLES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </Select>
        <input aria-label="College" value={college} onChange={(event) => filter(setCollege)(event.target.value)} placeholder="College" className={`${control} min-w-0 sm:w-44`} />
        <RowsSelect value={limit} onChange={filter(setLimit)} className="col-span-2" />
        {filtered && (
          <button type="button" onClick={() => { filter(setSearch)(''); setRole(''); setCollege(''); }} className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 px-2 text-sm font-medium text-accent-ink hover:underline">
            <FiX size={15} /> Clear filters
          </button>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="below-top sticky top-[4.5rem] z-20 flex items-center justify-between gap-3 rounded-lg border border-line bg-accent-soft px-4 py-2 text-sm font-medium text-accent-ink">
          <span>{selectedIds.length} selected</span>
          <div className="flex items-center gap-1">
            {can('broadcast:send') && <IconButton icon={FiSend} label="Email the selected people" tone="plain" onClick={() => setBroadcastOpen(true)} />}
            <IconButton icon={FiX} label="Clear selection" tone="plain" onClick={() => setSelectedIds([])} />
          </div>
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={reload} compact /> : (
          <UserTable
            users={users}
            selectedUserIds={selectedIds}
            onSelectUser={(id) => setSelectedIds((previous) => (previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]))}
            onSelectAll={(checked) => setSelectedIds(checked ? users.map((user) => user.id) : [])}
            isLoading={loading}
            canOpen={can('users:details')}
            canSelect={can('broadcast:send')}
            onExitUser={can(['gate:exit_user', 'gate:entry_exit']) ? setExitTarget : undefined}
          />
        )}
      </div>

      <Pager page={page} hasNext={Boolean(nextKey)} busy={loading} onPage={goTo} />

      {exitTarget && (
        <ExitUserModal
          userId={exitTarget.id}
          userName={exitTarget.full_name}
          onClose={(exited) => {
            setExitTarget(null);
            if (exited) reload();
          }}
        />
      )}
      {broadcastOpen && <BroadcastModal onClose={() => setBroadcastOpen(false)} onSubmit={sendBroadcast} selectedCount={selectedIds.length} />}
    </div>
  );
}
