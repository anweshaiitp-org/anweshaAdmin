const ENDED = ["SESSION_ENDED", "Invalid or expired token"];

/** Calls `onEnd` once when one of our own API routes says that this sign-in is no longer valid. */
export const watchSessionEnd = (onEnd: () => void): (() => void) => {
  const original = window.fetch;
  let ended = false;
  const watched: typeof window.fetch = async (...args) => {
    const response = await original(...args);
    if (response.status === 401 && !ended && response.url.startsWith(`${window.location.origin}/api/admin`)) {
      const body = await response.clone().json().catch(() => null);
      if (body && (ENDED.includes(body.code) || ENDED.includes(body.message))) {
        ended = true;
        onEnd();
      }
    }
    return response;
  };
  window.fetch = watched;
  return () => {
    if (window.fetch === watched) window.fetch = original;
  };
};
