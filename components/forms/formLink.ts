/** The address of a form on the public website. */
export function getPublicFormUrl(formId: string): string {
  const website = process.env.NEXT_PUBLIC_FRONTEND_URL?.replace(/\/$/, '');
  if (website) return `${website}/forms/${formId}`;
  if (typeof window === 'undefined') return `/forms/${formId}`;
  // admin.example.org -> example.org
  return `${window.location.origin.replace('//admin.', '//')}/forms/${formId}`;
}
