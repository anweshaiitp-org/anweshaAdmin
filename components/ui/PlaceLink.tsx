'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { arrival, lastOf, placeOf } from '@/lib/places';

type Props = Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string; /** The tabs of this section: the link opens the one seen last. */ pages?: string[] };

/** A link to a page of the portal that opens it as it was left. */
export default function PlaceLink({ href, pages, onClick, ...rest }: Props) {
  const router = useRouter();
  const open = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.pathname === href) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    arrival.restore = true;
    const inside = pages?.includes(window.location.pathname);
    router.push(placeOf((!inside && pages && lastOf(pages)) || href));
  };
  return <Link {...rest} href={href} onClick={open} />;
}
