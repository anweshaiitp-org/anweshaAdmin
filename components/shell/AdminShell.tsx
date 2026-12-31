'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import PlaceLink from '@/components/ui/PlaceLink';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { findNavItem, findTab, subPageName, visibleGroups } from '@/lib/navConfig';
import { pagePermissions } from '@/lib/access';
import { useNewTeamRequestCount } from '@/hooks/useNewTeamRequestCount';
import { useNewContactCount } from '@/hooks/useNewContactCount';
import { useSubmittedPaymentCount } from '@/hooks/useSubmittedPaymentCount';
import AccessGate from './AccessGate';
import Sidebar from './Sidebar';
import Topbar, { type Crumb } from './Topbar';
import { RouteProgress, ScrollKeeper } from './Navigation';
import PhoneTables from './PhoneTables';
import LeaveGuard from './LeaveGuard';
import Notices from './Notices';
import { ViewAsBar } from './ViewAs';

/* The menu open or closed to its icons, remembered on this computer. */
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const readCollapsed = () => { try { return localStorage.getItem('menu') === 'narrow'; } catch { return false; } };
const toggleCollapsed = () => {
  try { localStorage.setItem('menu', readCollapsed() ? 'wide' : 'narrow'); } catch { /* private window */ }
  listeners.forEach((listener) => listener());
};

function crumbList(item: ReturnType<typeof findNavItem>, tab: ReturnType<typeof findTab>, path: string): Crumb[] {
  const list: Crumb[] = [];
  if (item) list.push({ name: item.name, path: item.path });
  if (tab && tab.path !== item?.path) list.push({ name: tab.name });
  const sub = tab || path === item?.path ? undefined : subPageName(path);
  if (sub) list.push({ name: sub });
  return list.length ? list : [{ name: 'Admin' }];
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user } = useAuth();
  const { can } = useAccess();
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const [menuOpen, setMenuOpen] = useState(false);

  const newTeamRequests = useNewTeamRequestCount(!!user && can('fest:read'));
  const submittedPayments = useSubmittedPaymentCount(!!user && can('payments:verify'));
  const newContactMessages = useNewContactCount(!!user && can('fest:read'));
  const badges = { newTeamRequests, submittedPayments, newContactMessages };

  const groups = useMemo(() => (user ? visibleGroups(can) : []), [user, can]);
  const item = findNavItem(path);
  const tab = findTab(item, path);
  const tabs = tab ? item?.tabs?.filter((entry) => can(pagePermissions(entry.path))) || [] : [];

  const crumbs = crumbList(item, tab, path);
  const title = [...crumbs.map((crumb) => crumb.name).reverse(), 'Anwesha Admin'].join(' · ');


  useEffect(() => { document.title = title; }, [title]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const shared = { groups, activeName: item?.name, badges, collapsed };

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <RouteProgress />
      <ScrollKeeper />
      <PhoneTables />
      <LeaveGuard />

      <aside className={`sticky top-0 hidden h-dvh shrink-0 overflow-hidden bg-nav transition-[width] duration-300 ease-out dark:border-r dark:border-line lg:block ${collapsed ? 'w-16' : 'w-60'}`}>
        <Sidebar {...shared} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="motion-fade absolute inset-0 h-full w-full bg-black/60 backdrop-blur-[3px]" />
          <div className="motion-left relative h-full w-72 max-w-[85vw] bg-nav shadow-2xl">
            <Sidebar {...shared} onClose={() => setMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30">
          <ViewAsBar />
          <Notices />
          <Topbar crumbs={crumbs} groups={groups} onOpenMenu={() => setMenuOpen(true)} menuClosed={collapsed} onToggleMenu={toggleCollapsed} />
        </div>
        {tabs.length > 1 && (
          <nav aria-label={`${item?.name} pages`} className="border-b border-line bg-surface px-3 sm:px-8">
            <ul className="-mb-px flex gap-5 overflow-x-auto">
              {tabs.map((entry) => (
                <li key={entry.path}>
                  <PlaceLink
                    href={entry.path}
                    aria-current={entry.path === path ? 'page' : undefined}
                    className={`flex h-11 items-center whitespace-nowrap border-b-2 text-sm font-medium transition-colors ${
                      entry.path === path ? 'border-accent text-accent-ink' : 'border-transparent text-ink-2 hover:text-ink'
                    }`}
                  >
                    {entry.name}
                  </PlaceLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-5 sm:px-8 sm:py-8">
          <div key={path} className="motion-page"><AccessGate>{children}</AccessGate></div>
        </main>
      </div>
    </div>
  );
}
