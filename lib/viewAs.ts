/**
 * A Super Admin can look at the portal as any role. The choice is a cookie, so that our server knows it too:
 * `/api/admin/me` then answers with the access of that role, and `callBackend` refuses every change.
 * It only ever takes access away, so nobody gains anything by setting it by hand.
 */
export const VIEW_AS = 'view-as';

export const cleanRole = (value?: string | null): string => (value && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value.toUpperCase() : '');

/** The role this browser is looking as, or an empty text. */
export const readViewAs = (): string =>
  cleanRole(document.cookie.split('; ').find((item) => item.startsWith(`${VIEW_AS}=`))?.slice(VIEW_AS.length + 1));

export const forgetViewAs = () => { document.cookie = `${VIEW_AS}=; path=/; max-age=0; samesite=lax`; };

/** The page is loaded again, so nothing that the other role could see stays on it. */
export const startViewAs = (role: string) => {
  document.cookie = `${VIEW_AS}=${cleanRole(role)}; path=/; samesite=lax`;
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load on purpose
  window.location.assign('/admin');
};

export const stopViewAs = () => {
  forgetViewAs();
  window.location.reload();
};
