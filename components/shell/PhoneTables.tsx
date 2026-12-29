'use client';

import { useEffect } from 'react';

/**
 * On phones every table of the portal reads as a list of cards: each value gets the name of its column.
 * The names come from the table's own head, so pages need to do nothing. `data-keep` on a table leaves it as it is.
 */
const labelTables = (root: HTMLElement) => {
  root.querySelectorAll<HTMLTableElement>('table:not([data-keep])').forEach((table) => {
    const head = table.tHead?.rows[table.tHead.rows.length - 1];
    if (!head || head.cells.length < 3) return;
    const names = Array.from(head.cells).map((cell) => (cell.textContent || '').trim());
    if (!table.classList.contains('stack')) table.classList.add('stack');
    Array.from(table.tBodies).forEach((body) => Array.from(body.rows).forEach((row) => {
      if (row.cells.length !== names.length) return;
      Array.from(row.cells).forEach((cell, index) => {
        if (cell.dataset.label !== names[index]) cell.dataset.label = names[index];
      });
    }));
  });
};

export default function PhoneTables() {
  useEffect(() => {
    let frame = 0;
    const run = () => {
      frame = 0;
      labelTables(document.body);
    };
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(run); });
    observer.observe(document.body, { childList: true, subtree: true });
    run();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
