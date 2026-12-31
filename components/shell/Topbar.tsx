'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FiChevronRight, FiLink, FiLock, FiLogOut, FiMenu, FiDroplet, FiEye, FiMoon, FiSidebar, FiSun, FiUser } from 'react-icons/fi';
import Menu, { MenuItem, MenuLine } from '@/components/ui/Menu';
import PlaceLink from '@/components/ui/PlaceLink';
import type { NavGroup } from '@/lib/navConfig';
import QuickSearch from './QuickSearch';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { ViewAsDialog } from './ViewAs';
import { roleName } from '@/lib/roleNames';

export interface Crumb { name: string; path?: string }

interface TopbarProps {
  crumbs: Crumb[];
  /** What this person may open, for the search. */
  groups: NavGroup[];
  /** Opens the drawer on phones and tablets. */
  onOpenMenu: () => void;
  /** On larger screens the menu is either open or closed to its icons. */
  menuClosed: boolean;
  onToggleMenu: () => void;
}

export default function Topbar({ crumbs, groups, onOpenMenu, menuClosed, onToggleMenu }: TopbarProps) {
  const { user, logout, isDarkMode, toggleTheme } = useAuth();
  const { role, isSuperAdmin } = useAccess();
  const [choosing, setChoosing] = useState(false);

  const name = user?.name || user?.email || '';
  const iconButton = 'flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink sm:h-9 sm:w-9';

  return (
    <header className="flex h-16 items-center gap-2 border-b border-line bg-surface/85 px-3 backdrop-blur-md sm:px-8">
      <button type="button" onClick={onOpenMenu} aria-label="Open menu" className={`${iconButton} -ml-1 lg:hidden`}><FiMenu size={20} /></button>
      <button type="button" onClick={onToggleMenu} aria-label={menuClosed ? 'Open menu' : 'Close menu'} aria-expanded={!menuClosed} data-tip={menuClosed ? 'Open menu' : 'Close menu'} className={`${iconButton} -ml-3 !hidden lg:!flex`}><FiSidebar size={18} /></button>

      <nav aria-label="Where you are" className="min-w-0 flex-1">
        <ol className="flex items-center gap-1.5 text-sm">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <li key={`${crumb.name}-${index}`} className={`flex min-w-0 items-center gap-1.5 ${last ? '' : 'hidden sm:flex'}`}>
                {index > 0 && <FiChevronRight size={14} className="hidden shrink-0 text-ink-3 sm:block" aria-hidden />}
                {crumb.path && !last
                  ? <PlaceLink href={crumb.path} className="truncate text-ink-2 hover:text-ink">{crumb.name}</PlaceLink>
                  : <span aria-current={last ? 'page' : undefined} className={`truncate ${last ? 'font-medium text-ink' : 'text-ink-2'}`}>{crumb.name}</span>}
              </li>
            );
          })}
        </ol>
      </nav>

      <QuickSearch groups={groups} />
      <Link href="/admin/appearance" aria-label="Change colours" data-tip="Change colours" className={iconButton}><FiDroplet size={18} /></Link>
      <button type="button" onClick={toggleTheme} aria-label={isDarkMode ? 'Light theme' : 'Dark theme'} data-tip={isDarkMode ? 'Light theme' : 'Dark theme'} className={iconButton}>
        {isDarkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
      </button>

      <div ref={menu} className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label="Your account"
          aria-haspopup="menu"
          aria-expanded={open}
          data-tip={open ? undefined : name || 'Your account'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white ring-2 ring-accent/20 transition-shadow hover:ring-4"
        >
          {name ? name.trim()[0].toUpperCase() : <FiUser size={16} />}
        </button>
        {open && (
          <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface shadow-xl motion-pop">
            <div className="border-b border-line px-3 py-3">
              <p className="truncate text-sm font-semibold text-ink">{user?.name || 'Your account'}</p>
              <p className="truncate text-xs text-ink-2">{user?.email}</p>
              {role && <p className="mt-1.5 inline-block rounded bg-surface-2 px-1.5 py-0.5 text-xs text-ink-2">{roleName(role)}</p>}
            </div>
            <Link role="menuitem" href="/admin/profile" onClick={() => setOpen(false)} className={item}><FiUser size={16} className="text-ink-3" /> My profile</Link>
            <Link role="menuitem" href="/admin/quick-links" onClick={() => setOpen(false)} className={item}><FiLink size={16} className="text-ink-3" /> Quick links</Link>
            <Link role="menuitem" href="/admin/appearance" onClick={() => setOpen(false)} className={item}><FiDroplet size={16} className="text-ink-3" /> Appearance</Link>
            {isSuperAdmin && <button role="menuitem" type="button" onClick={() => { setOpen(false); setChoosing(true); }} className={item}><FiEye size={16} className="text-ink-3" /> View as a role</button>}
            <Link role="menuitem" href="/admin/change-password" onClick={() => setOpen(false)} className={item}><FiLock size={16} className="text-ink-3" /> Change password</Link>
            <button role="menuitem" type="button" onClick={() => void logout()} className={`${item} border-t border-line`}><FiLogOut size={16} className="text-ink-3" /> Sign out</button>
          </div>
        }
      >
        <MenuItem icon={FiUser} href="/admin/profile">My profile</MenuItem>
        <MenuItem icon={FiDroplet} href="/admin/appearance">Appearance</MenuItem>
        {isSuperAdmin && <MenuItem icon={FiEye} onSelect={() => setChoosing(true)}>View as a role</MenuItem>}
        <MenuItem icon={FiLock} href="/admin/change-password">Change password</MenuItem>
        <MenuLine />
        <MenuItem icon={FiLogOut} onSelect={() => void logout()}>Sign out</MenuItem>
      </Menu>
      {choosing && <ViewAsDialog onClose={() => setChoosing(false)} />}
    </header>
  );
}
