import { useSyncExternalStore } from 'react';
import { LOOK_KEY, parseLook, PRESETS, type Look } from '@/lib/look';

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

const textOf = (look: Look) => `${look.hue},${look.second},${look.strength}`;
const usual = textOf(PRESETS[0]);
let current: string | null = null;
const read = () => {
  if (current === null) {
    try { current = textOf(parseLook(localStorage.getItem(LOOK_KEY))); } catch { current = usual; }
  }
  return current;
};

const setLook = (look: Look) => {
  current = textOf(look);
  const { style } = document.documentElement;
  style.setProperty('--hue', String(look.hue));
  style.setProperty('--hue-2', String(look.second));
  style.setProperty('--strength', String(look.strength));
  try { localStorage.setItem(LOOK_KEY, current); } catch { /* private window: holds until the page is closed */ }
  listeners.forEach((listener) => listener());
};

/** The chosen colours, remembered in this browser. */
export function useLook(): [Look, (look: Look) => void] {
  return [parseLook(useSyncExternalStore(subscribe, read, () => usual)), setLook];
}
