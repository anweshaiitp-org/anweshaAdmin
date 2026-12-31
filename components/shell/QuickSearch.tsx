'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import { Dialog } from 'radix-ui';
import { FiCalendar, FiDroplet, FiFileText, FiLock, FiMoon, FiSearch, FiSun, FiUser, FiUserPlus } from 'react-icons/fi';
import { popupItem } from '@/components/ui/styles';
import { useConfirm } from '@/components/ui/useConfirm';
import { useAccess } from '@/context/AccessContext';
import { useAuth } from '@/context/AuthContext';
import { wouldBeLost } from '@/hooks/useUnsaved';
import { pagePermissions } from '@/lib/access';
import type { NavGroup } from '@/lib/navConfig';
import { placeOf } from '@/lib/places';
import { LEAVE_QUESTION } from './LeaveGuard';

interface Entry { key: string; name: string; from?: string; icon: React.ElementType; run: () => void }

/** Every page this person may open, and the most common actions, found by typing. Opens with Ctrl K. */
export default function QuickSearch({ groups }: { groups: NavGroup[] }) {
  const router = useRouter();
  const { can } = useAccess();
  const { isDarkMode, toggleTheme } = useAuth();
  const [open, setOpen] = useState(false);
  const [confirm, question] = useConfirm();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      event.preventDefault();
      // Not over an open window: what is typed there would be left behind
      if (!document.querySelector('[role=dialog][aria-modal=true]')) setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const go = async (path: string) => {
    setOpen(false);
    if (path.split('?')[0] === window.location.pathname && !path.includes('?')) return;
    if (wouldBeLost() && !(await confirm(LEAVE_QUESTION))) return;
    router.push(path.includes('?') ? path : placeOf(path));
  };
  const may = (path: string) => can(pagePermissions(path));

  const pages = groups.map((group) => ({
    name: group.name,
    entries: group.items.flatMap((item): Entry[] =>
      (item.tabs || [{ name: item.name, path: item.path }]).filter((page) => may(page.path)).map((page) => ({
        key: page.path, name: page.name, from: page.name === item.name ? undefined : item.name, icon: item.icon, run: () => void go(page.path),
      }))),
  }));
  const actions: Entry[] = [
    ...(may('/admin/events/add') ? [{ key: 'new-event', name: 'New event', icon: FiCalendar, run: () => void go('/admin/events/add') }] : []),
    ...(can('forms:manage') ? [{ key: 'new-form', name: 'New form', icon: FiFileText, run: () => void go('/admin/forms?new=1') }] : []),
    ...(may('/admin/users/invite') ? [{ key: 'invite', name: 'Invite staff', icon: FiUserPlus, run: () => void go('/admin/users/invite') }] : []),
    { key: 'theme', name: isDarkMode ? 'Light theme' : 'Dark theme', icon: isDarkMode ? FiSun : FiMoon, run: () => { setOpen(false); toggleTheme(); } },
    { key: 'look', name: 'Appearance', icon: FiDroplet, run: () => void go('/admin/appearance') },
    { key: 'me', name: 'My profile', icon: FiUser, run: () => void go('/admin/profile') },
    { key: 'password', name: 'Change password', icon: FiLock, run: () => void go('/admin/change-password') },
  ];
  const list = [...pages, { name: 'Actions', entries: actions }].filter((group) => group.entries.length > 0);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search pages and actions" aria-keyshortcuts="Control+K" className="flex h-10 w-10 items-center justify-center gap-2 rounded-lg text-sm text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink sm:h-9 sm:w-9 md:w-52 md:justify-start md:border md:border-line md:px-3 md:text-ink-3 md:hover:border-line-strong">
        <FiSearch size={16} aria-hidden className="shrink-0" />
        <span className="hidden flex-1 text-left md:inline">Search</span>
        <kbd className="hidden rounded border border-line bg-surface-2 px-1.5 font-sans text-[11px] text-ink-3 md:inline">Ctrl K</kbd>
      </button>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="motion-fade fixed inset-0 z-[70] bg-black/60 backdrop-blur-[3px]" />
          <Dialog.Content aria-modal="true" aria-describedby={undefined} className="motion-fade fixed inset-x-3 top-[10dvh] z-[71] mx-auto max-w-xl overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-2xl outline-none">
            <Dialog.Title className="sr-only">Search pages and actions</Dialog.Title>
            <Command loop vimBindings={false} label="Pages and actions">
              <div className="flex h-13 items-center gap-3 border-b border-line px-4">
                <FiSearch size={18} aria-hidden className="shrink-0 text-ink-3" />
                <Command.Input placeholder="Search pages and actions" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
              </div>
              <Command.List className="max-h-[min(24rem,65dvh)] scroll-py-2 overflow-y-auto overscroll-contain p-2">
                <Command.Empty className="px-3 py-8 text-center text-sm text-ink-2">Nothing found.</Command.Empty>
                {list.map((group) => (
                  <Command.Group key={group.name} heading={group.name} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-3">
                    {group.entries.map((entry) => (
                      <Command.Item key={entry.key} value={entry.key} keywords={[entry.name, entry.from || '']} onSelect={entry.run} className={`${popupItem} data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-ink`}>
                        <entry.icon size={16} aria-hidden className="shrink-0 opacity-70" />
                        <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                        {entry.from && <span className="shrink-0 text-xs text-ink-3">{entry.from}</span>}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
              </Command.List>
            </Command>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {question}
    </>
  );
}
