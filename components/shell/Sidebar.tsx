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
    <div className="flex h-full flex-col bg-nav bg-[radial-gradient(90%_40%_at_0%_0%,color-mix(in_oklab,var(--glow)_26%,transparent),transparent)] text-white">
      <div className={`flex h-16 shrink-0 items-center border-b border-nav-line ${narrow ? 'justify-center' : 'justify-between pl-4 pr-2'}`}>
        <PlaceLink href="/admin" onClick={onClose} aria-label="Anwesha Admin, dashboard" className="flex items-center gap-2.5 rounded-lg text-white">
          <AnweshaLogo className="h-7 w-7 text-white" />
          {!narrow && <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">Anwesha Admin</span>}
        </PlaceLink>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-lg text-nav-ink hover:bg-white/10 hover:text-white">
            <FiX size={20} />
          </button>
        )}
      </div>

      <nav ref={menu} aria-label="Main" className={`slim-scroll flex-1 overflow-y-auto py-3 ${narrow ? 'px-2' : 'px-3'}`}>
        {groups.map((group, index) => (
          <div key={group.name || 'top'} className={index === 0 ? '' : narrow ? 'mt-2 border-t border-nav-line pt-2' : 'mt-5'}>
            {group.name && !narrow && <p className="mb-1 whitespace-nowrap px-2.5 text-[11px] font-medium tracking-wide text-nav-ink/75">{group.name}</p>}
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
                      className={`group relative flex items-center rounded-lg text-sm transition-colors duration-150 focus-visible:outline-white ${
                        narrow ? 'mx-auto h-10 w-10 justify-center' : `gap-3 px-2.5 ${onClose ? 'h-11' : 'h-9'}`
                      } ${active ? 'bg-white/12 font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]' : 'font-medium text-nav-ink hover:bg-white/6 hover:text-white'}`}
                    >
                      {active && <span aria-hidden className={`motion-fade absolute top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[var(--c2)] ${narrow ? '-left-1' : 'left-0'}`} />}
                      <item.icon size={18} className={`shrink-0 transition-colors ${active ? 'text-blue-300' : ''}`} aria-hidden />
                      {!narrow && <span className="truncate">{item.name}</span>}
                      {badge > 0 && (narrow
                        ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-nav" />
                        : <span className="ml-auto rounded-md bg-amber-300 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-amber-950">{badge > 99 ? '99+' : badge}</span>)}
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
