'use client';

import { Toaster as Messages } from 'sonner';
import { FiAlertTriangle, FiCheck, FiInfo, FiLoader } from 'react-icons/fi';

const circle = 'flex h-6 w-6 items-center justify-center rounded-full';

/** The short messages after an action, in the colours of the portal. */
export default function Toaster() {
  return (
    <Messages
      position="bottom-right"
      gap={10}
      offset={20}
      mobileOffset={12}
      icons={{
        success: <span className={`${circle} bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300`}><FiCheck size={14} /></span>,
        error: <span className={`${circle} bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300`}><FiAlertTriangle size={13} /></span>,
        info: <span className={`${circle} bg-accent-soft text-accent-ink`}><FiInfo size={14} /></span>,
        loading: <span className={`${circle} bg-surface-2 text-ink-2`}><FiLoader size={14} className="animate-spin" /></span>,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: 'flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 font-sans text-sm font-medium text-ink shadow-xl sm:w-(--width)',
          icon: 'flex shrink-0 items-center justify-center',
          content: 'min-w-0 [overflow-wrap:anywhere]',
        },
      }}
    />
  );
}
