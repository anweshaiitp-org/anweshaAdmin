/** Only pages of this site: a link that sends people elsewhere after sign-in could imitate our login page. */
export const safeReturnPath = (value: string | null | undefined, fallback: string): string => {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\s\u0000-\u001f]/.test(value)) return fallback;
  return value;
};
