/** Whether the portal can be reached, for the bar at the top and for the messages of failed requests. */
export const NO_NETWORK = 'No network. Check your connection and try again.';
const PROBE_MS = 4_000;

let up = true;
let asking = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const set = (next: boolean) => {
  if (up === next) return;
  up = next;
  listeners.forEach((listener) => listener());
};

/** Asks for a small file of the portal itself. While there is no answer it asks again every few seconds. */
export const checkNetwork = async () => {
  if (asking) return;
  asking = true;
  clearTimeout(timer);
  let reached = false;
  if (navigator.onLine) {
    try {
      await fetch(`/icon.png?check=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(PROBE_MS) });
      reached = true;
    } catch { /* still away */ }
  }
  asking = false;
  set(reached);
  if (!reached) timer = setTimeout(() => void checkNetwork(), PROBE_MS);
};

const goneOffline = () => { set(false); void checkNetwork(); };
const cameBack = () => void checkNetwork();

export const subscribeNetwork = (listener: () => void) => {
  if (listeners.size === 0) {
    window.addEventListener('offline', goneOffline);
    window.addEventListener('online', cameBack);
    if (!navigator.onLine) setTimeout(goneOffline);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearTimeout(timer);
    window.removeEventListener('offline', goneOffline);
    window.removeEventListener('online', cameBack);
  };
};
export const isNetworkUp = () => up;
