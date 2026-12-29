/** An Aadhaar number is shown with only its last 4 digits, here and in every file made by the portal. */
export const maskAadhaar = (value?: string | null): string => {
  const digits = (value || '').replace(/\D/g, '');
  return digits.length >= 4 ? `XXXX XXXX ${digits.slice(-4)}` : value ? 'XXXX' : '';
};
