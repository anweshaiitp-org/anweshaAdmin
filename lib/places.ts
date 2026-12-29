/**
 * Where the person was on each page of the portal in this tab: filters, page number and open item (all kept in the
 * address). Links of the menu lead back to that place, just as the Back button does.
 */
const KEY = 'places';
const read = (): Record<string, string> => {
  try { return JSON.parse(sessionStorage.getItem(KEY) || '{}') as Record<string, string>; } catch { return {}; }
};

export const rememberPlace = () => {
  try {
    // The page seen last is always the last entry
    const { [window.location.pathname]: _old, ...others } = read();
    void _old;
    sessionStorage.setItem(KEY, JSON.stringify({ ...others, [window.location.pathname]: window.location.search }));
  } catch { /* private window */ }
};

export const placeOf = (path: string) => path + (read()[path] || '');

/** Of the pages of one section, the one that was open last. */
export const lastOf = (paths: string[]) => Object.keys(read()).reverse().find((path) => paths.includes(path));

/** Set just before a page is opened again, so that the shell also brings back the scroll position. */
export const arrival = { restore: false };
