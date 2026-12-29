'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useDebounced } from '@/hooks/useDebounced';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchUsers } from '@/lib/userService';
import { fetchPermissionCatalogue, fetchPersonAccess, savePersonAccess, type PersonAccess } from '@/lib/roleService';
import { groupPermissions, holds, permissionLabel, SUPER_ADMIN, type Permission } from '@/lib/access';
import { roleName } from '@/lib/roleNames';
import { errorText } from '@/lib/format';
import type { User } from '@/types/users';
import Badge from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import SearchField from '@/components/ui/SearchField';
import Section from '@/components/ui/Section';
import { EmptyState, ErrorState, PageSkeleton, TableSkeleton } from '@/components/ui/States';
import { card, primary, secondary } from '@/components/ui/styles';

type Choice = 'role' | 'allow' | 'block';
const CHOICES: { value: Choice; text: string }[] = [{ value: 'role', text: 'As role' }, { value: 'allow', text: 'Allow' }, { value: 'block', text: 'Block' }];

export default function PeopleAccessPage() {
  const [person, setPerson] = useUrlState('person', '');
  return person ? <Person key={person} id={person} onClose={() => setPerson('')} /> : <Search onOpen={setPerson} />;
}

function Search({ onOpen }: { onOpen: (id: string) => void }) {
  const [search, setSearch] = useUrlState('q', '');
  const query = useDebounced(search.trim());
  const [answer, setAnswer] = useState<{ query: string; users?: User[]; error?: string }>({ query: '' });

  useEffect(() => {
    if (query.length < 2) return;
    let active = true;
    fetchUsers({ search: query, limit: 20 })
      .then((res) => { if (active) setAnswer({ query, users: res.users || [] }); })
      .catch((err) => { if (active) setAnswer({ query, error: errorText(err, 'The search did not work.') }); });
    return () => { active = false; };
  }, [query]);

  return (
    <div className="space-y-5">
      <PageHeader title="Access of one person" description="Give or block single permissions, on top of the person's role." />
      <SearchField value={search} onChange={setSearch} placeholder="Name, email, phone or Anwesha ID" className="sm:max-w-md" />
      <div className={`${card} overflow-hidden`}>
        {query.length < 2 ? <EmptyState title="Search for a person">Enter at least 2 letters.</EmptyState>
          : answer.query !== query ? <TableSkeleton rows={3} />
          : answer.error ? <ErrorState message={answer.error} compact />
          : !answer.users?.length ? <EmptyState title="Nobody found" />
          : (
            <ul className="divide-y divide-line">
              {answer.users.map((user) => (
                <li key={user.id}>
                  <button type="button" onClick={() => onOpen(user.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/60">
                    <span className="min-w-0"><span className="block truncate text-sm font-semibold">{user.full_name || user.email_id}</span><span className="block truncate text-xs text-ink-3">{user.email_id}</span></span>
                    <Badge tone={user.role === 'USER' ? 'neutral' : 'brand'}>{roleName(user.role)}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
      </div>
    </div>
  );
}

function Person({ id, onClose }: { id: string; onClose: () => void }) {
  const [person, setPerson] = useState<PersonAccess | null>(null);
  const [catalogue, setCatalogue] = useState<Permission[]>([]);
  const [allowed, setAllowed] = useState<Permission[]>([]);
  const [blocked, setBlocked] = useState<Permission[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [permissions, access] = await Promise.all([fetchPermissionCatalogue(), fetchPersonAccess(id)]);
      setCatalogue(permissions);
      setPerson(access);
      setAllowed(access.custom_permissions || []);
      setBlocked(access.denied_permissions || []);
    } catch (err) {
      setError(errorText(err, 'The access of this person could not be loaded.'));
    }
  }, [id]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const groups = useMemo(() => Object.entries(groupPermissions(catalogue)), [catalogue]);
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!person) return <PageSkeleton />;

  const same = (a: string[], b: string[] = []) => a.length === b.length && a.every((item) => b.includes(item));
  const changed = !same(allowed, person.custom_permissions) || !same(blocked, person.denied_permissions);
  const everything = person.role === SUPER_ADMIN;
  const choose = (permission: Permission, choice: Choice) => {
    setAllowed((list) => [...list.filter((item) => item !== permission), ...(choice === 'allow' ? [permission] : [])]);
    setBlocked((list) => [...list.filter((item) => item !== permission), ...(choice === 'block' ? [permission] : [])]);
  };
  const save = async () => {
    setSaving(true);
    try {
      await savePersonAccess(person.user_id, allowed, blocked);
      setPerson({ ...person, custom_permissions: allowed, denied_permissions: blocked });
      toast.success('Access saved.');
    } catch (err) {
      toast.error(errorText(err, 'The access could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title={person.name || person.email || 'Person'} description={<span className="flex flex-wrap items-center gap-2">{person.email} <Badge tone="brand">{roleName(person.role)}</Badge></span>} actions={<IconButton icon={FiX} label="Choose another person" onClick={onClose} />} />
      {everything ? <EmptyState title="A Super Admin can always do everything" /> : (
        <>
          {person.role === 'USER' && <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink-2">This is a participant and cannot sign in to the portal. Give a staff role first, on the user&apos;s page.</p>}
          <div className="columns-1 gap-4 lg:columns-2">
            {groups.map(([name, list]) => (
              <Section key={name} title={name} className="mb-4 break-inside-avoid" flush>
                <ul className="divide-y divide-line">
                  {list.map((permission) => {
                    const choice: Choice = blocked.includes(permission) ? 'block' : allowed.includes(permission) ? 'allow' : 'role';
                    const fromRole = holds(person.role_permissions, permission);
                    const has = choice === 'allow' || (choice === 'role' && fromRole);
                    return (
                      <li key={permission} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                        <span className="text-sm" data-tip={permission}>
                          {permissionLabel(permission)}
                          <span className={`block text-xs ${has ? 'text-emerald-700 dark:text-emerald-400' : 'text-ink-3'}`}>{has ? 'Has it' : 'Does not have it'}{choice === 'role' ? (fromRole ? ', from the role' : '') : ', set here'}</span>
                        </span>
                        <span role="group" aria-label={permissionLabel(permission)} className="inline-flex overflow-hidden rounded-lg border border-line-strong">
                          {CHOICES.map((item) => (
                            <button key={item.value} type="button" aria-pressed={choice === item.value} onClick={() => choose(permission, item.value)} className={`h-8 border-l border-line-strong px-2.5 text-xs font-medium first:border-l-0 ${choice !== item.value ? 'text-ink-2 hover:bg-surface-2' : item.value === 'block' ? 'bg-rose-600 text-white' : item.value === 'allow' ? 'bg-emerald-700 text-white' : 'bg-surface-2 text-ink'}`}>{item.text}</button>
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            ))}
          </div>
          <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-line bg-canvas py-3">
            <span className="text-sm text-ink-2">{allowed.length} allowed, {blocked.length} blocked</span>
            <div className="flex gap-2">
              <button type="button" className={secondary} disabled={saving || (allowed.length === 0 && blocked.length === 0)} onClick={() => { setAllowed([]); setBlocked([]); }}>Use the role only</button>
              <button type="button" className={primary} disabled={saving || !changed} onClick={() => void save()}>{saving ? 'Saving' : 'Save'}</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
