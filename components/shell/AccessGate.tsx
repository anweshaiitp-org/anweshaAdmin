'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { FiLock, FiX } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import { useAccess } from '@/context/AccessContext';
import { pagePermissions, permissionLabel } from '@/lib/access';
import { onRefused } from '@/lib/clientFetch';
import { NoAccess, PageSkeleton } from '@/components/ui/States';

/** Shows the page, or says on the same page that this person may not see it. */
export default function AccessGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { isLoading, user } = useAuth();
  const { can, isCertain } = useAccess();
  const wanted = pagePermissions(path);
  const allowed = can(wanted);

  if (isLoading || !user || (!allowed && !isCertain)) return <PageSkeleton />;
  if (!allowed) return <NoAccess permission={wanted} />;
  return (
    <>
      <RefusedNotice key={path} />
      {children}
    </>
  );
}

/** A page that opens while one of its parts is refused: the rest stays usable. */
function RefusedNotice() {
  const [parts, setParts] = useState<string[]>([]);
  const [closed, setClosed] = useState(false);

  useEffect(() => onRefused(({ permission }) => {
    const name = permission ? permissionLabel(permission) : '';
    setParts((previous) => (previous.includes(name) ? previous : [...previous, name]));
  }), []);

  if (parts.length === 0 || closed) return null;
  const named = parts.filter(Boolean);
  return (
    <div role="status" className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
      <FiLock size={16} className="mt-0.5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">
        You do not have permission for a part of this page{named.length > 0 && <>: <span className="font-medium">{named.join(', ')}</span></>}. That part is left out.
      </p>
      <button type="button" onClick={() => setClosed(true)} aria-label="Close" className="-m-1 shrink-0 rounded p-1 hover:bg-amber-100 dark:hover:bg-amber-500/20"><FiX size={16} /></button>
    </div>
  );
}
