'use client';

import React, { useCallback, useState } from 'react';
import Dialog from './Dialog';
import { button, primary, secondary } from './styles';

interface Question { title: string; body: React.ReactNode; action: string; /** For steps that take nothing away. */ safe?: boolean }

/** `if (!(await confirm({...}))) return;` with a dialog that looks like the rest of the portal. */
export function useConfirm(): [(question: Question) => Promise<boolean>, React.ReactNode] {
  const [open, setOpen] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  const confirm = useCallback((question: Question) => new Promise<boolean>((resolve) => {
    setOpen({ ...question, answer: (yes) => { setOpen(null); resolve(yes); } });
  }), []);

  const dialog = open && (
    <Dialog
      compact
      title={open.title}
      onClose={() => open.answer(false)}
      footer={
        <>
          <button type="button" className={secondary} onClick={() => open.answer(false)}>Cancel</button>
          <button type="button" className={open.safe ? primary : `${button} bg-rose-600 text-white hover:bg-rose-700`} onClick={() => open.answer(true)}>{open.action}</button>
        </>
      }
    >
      <div className="text-sm text-ink-2">{open.body}</div>
    </Dialog>
  );
  return [confirm, dialog];
}
