/** Class names that several pages share, built from the tokens in globals.css, so they fit both themes. */
export const card = 'rounded-lg border border-line bg-surface';
export const control =
  'h-10 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-accent focus:ring-3 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-60 sm:h-9';
export const area = control.replace('h-10', 'min-h-24 py-2').replace(' sm:h-9', '');
export const label = 'mb-1.5 block text-sm font-medium text-ink';
export const hint = 'mt-1 text-xs text-ink-3';
export const button = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:h-9';
export const primary = `${button} bg-accent text-white hover:brightness-110`;
export const secondary = `${button} border border-line-strong bg-surface text-ink hover:bg-surface-2`;
export const th = 'whitespace-nowrap px-4 py-2.5 text-left text-xs font-medium text-ink-3';
export const td = 'px-4 py-3 align-middle text-sm text-ink';
export const thead = 'border-b border-line bg-surface-2/60';
export const rows = 'divide-y divide-line';
