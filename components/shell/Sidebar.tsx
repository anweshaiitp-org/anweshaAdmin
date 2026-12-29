'use client';

import { useEffect, useRef } from 'react';
import PlaceLink from '@/components/ui/PlaceLink';
import { FiX } from 'react-icons/fi';
import AnweshaLogo from '@/components/AnweshaLogo';
import type { NavGroup, SidebarBadge } from '@/lib/navConfig';

interface SidebarProps {
  groups: NavGroup[];
  activeName?: string;
  badges: Record<SidebarBadge, number>;
  /** Closed: icons only, each shows its name on hover. */
  collapsed: boolean;
  /** Inside the drawer on phones, where it always shows names. */
  onClose?: () => void;
}

export default function Sidebar({ groups, activeName, badges, collapsed, onClose }: SidebarProps) {
  const narrow = collapsed && !onClose;
  const menu = useRef<HTMLElement>(null);
  const shown = groups.length > 0;

  // The chosen item can be below the fold of a long menu: bring it into view without moving the page.
  useEffect(() => {
    const box = menu.current;
    const item = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !item) return;
    const [outer, inner] = [box.getBoundingClientRect(), item.getBoundingClientRect()];
    if (inner.top < outer.top || inner.bottom > outer.bottom) box.scrollTop += inner.top - outer.top - (outer.height - inner.height) / 2;
  }, [activeName, shown]);

  return (
    <div className="flex h-full flex-col">
      <div className={`flex h-14 shrink-0 items-center border-b border-line ${narrow ? 'justify-center' : 'justify-between pl-4 pr-2'}`}>
        <PlaceLink href="/admin" onClick={onClose} aria-label="Anwesha Admin, dashboard" className="flex items-center gap-2.5 text-ink">
          <AnweshaLogo className="h-7 w-7 text-accent-ink" />
          {!narrow && <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">Anwesha Admin</span>}
        </PlaceLink>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2">
            <FiX size={20} />
          </button>
        )}
      </div>

      <nav ref={menu} aria-label="Main" className={`slim-scroll flex-1 overflow-y-auto py-3 ${narrow ? 'px-2' : 'px-3'}`}>
        {groups.map((group, index) => (
          <div key={group.name || 'top'} className={index === 0 ? '' : narrow ? 'mt-2 border-t border-line pt-2' : 'mt-5'}>
            {group.name && !narrow && <p className="mb-1 whitespace-nowrap px-2.5 text-xs font-medium text-ink-3">{group.name}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.name === activeName;
                const badge = item.badge ? badges[item.badge] : 0;
                const label = badge ? `${item.name}, ${badge} new` : item.name;
                return (
                  <li key={item.name}>
                    <PlaceLink
                      href={item.path}
                      pages={item.tabs?.map((tab) => tab.path)}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      aria-label={narrow ? label : undefined}
                      data-tip={narrow ? label : undefined}
                      data-tip-side="right"
                      className={`relative flex items-center rounded-lg text-sm transition-colors ${
                        narrow ? 'mx-auto h-10 w-10 justify-center' : `gap-3 px-2.5 ${onClose ? 'h-11' : 'h-9'}`
                      } ${active ? 'bg-accent-soft font-semibold text-accent-ink' : 'font-medium text-ink-2 hover:bg-surface-2 hover:text-ink'}`}
                    >
                      <item.icon size={18} className="shrink-0" aria-hidden />
                      {!narrow && <span className="truncate">{item.name}</span>}
                      {badge > 0 && (narrow
                        ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-surface" />
                        : <span className="ml-auto rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">{badge > 99 ? '99+' : badge}</span>)}
                    </PlaceLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}
