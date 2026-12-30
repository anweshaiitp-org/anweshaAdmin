'use client';

import React from 'react';
import Link from 'next/link';
import { DropdownMenu } from 'radix-ui';
import { popup, popupItem } from './styles';

interface MenuProps {
  /** The button that opens it. */
  trigger: React.ReactElement;
  label: string;
  /** Above the entries, for example whose menu it is. */
  header?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** A list of things to do, opened by a button. */
export default function Menu({ trigger, label, header, children, className = 'w-52' }: MenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        {/* The page below must not take a click in the menu for a click on a row */}
        <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={8} aria-label={label} onClick={(event) => event.stopPropagation()} className={`${popup} ${className}`}>
          {header}
          <div className="p-1">{children}</div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({ icon: Icon, children, onSelect, href, danger }: { icon: React.ElementType; children: React.ReactNode; onSelect?: () => void; href?: string; danger?: boolean }) {
  const classes = `${popupItem} w-full data-[highlighted]:bg-surface-2 ${danger ? 'text-rose-600 dark:text-rose-400' : 'text-ink'}`;
  const body = <><Icon size={16} aria-hidden className={`shrink-0 ${danger ? '' : 'text-ink-3'}`} />{children}</>;
  return href
    ? <DropdownMenu.Item asChild><Link href={href} className={classes}>{body}</Link></DropdownMenu.Item>
    : <DropdownMenu.Item onSelect={onSelect} className={classes}>{body}</DropdownMenu.Item>;
}

export const MenuLabel = ({ children }: { children: React.ReactNode }) => <DropdownMenu.Label className="px-2.5 pb-1 pt-2 text-xs font-medium text-ink-3">{children}</DropdownMenu.Label>;
export const MenuLine = () => <DropdownMenu.Separator className="my-1 h-px bg-line" />;
