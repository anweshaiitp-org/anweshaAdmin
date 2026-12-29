import { useEffect } from 'react';

/** Everything on screen that was changed and not saved. `kept` work survives opening another page, but not closing the tab. */
const open = new Set<{ kept: boolean }>();

export const hasUnsaved = () => open.size > 0;
export const wouldBeLost = () => [...open].some((item) => !item.kept);

/** Asks before the person leaves while `dirty`. Pass false while saving, so that the step after it is not held up. */
export function useUnsaved(dirty: boolean, { kept = false }: { kept?: boolean } = {}) {
  useEffect(() => {
    if (!dirty) return;
    const mine = { kept };
    open.add(mine);
    return () => { open.delete(mine); };
  }, [dirty, kept]);
}
