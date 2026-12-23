/**
 * One spreadsheet cell. Text that people typed on the website and that starts like a formula gets an apostrophe,
 * so Excel shows it instead of running it.
 */
export const csvText = (value: unknown): string => {
  const text = value === null || value === undefined ? '' : String(value);
  return typeof value !== 'number' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
};

export const csvQuoted = (value: unknown): string => `"${csvText(value).replace(/"/g, '""')}"`;
