import { area, button, card, control, primary, rows, secondary } from '@/components/ui/styles';

/** Older names for the shared styles. `dark` is no longer needed: the colours follow the theme by themselves. */
interface InputOptions { invalid?: boolean; icon?: boolean }

export const festInput = (_dark?: boolean, { invalid = false, icon = false }: InputOptions = {}) =>
  `${control} w-full ${icon ? 'pl-9' : ''} ${invalid ? '!border-rose-500' : ''}`;
export const festArea = `${area} w-full`;
export const festCard = (_dark?: boolean) => card;
export const festInner = (_dark?: boolean) => 'rounded-lg border border-line bg-surface-2/60';
export const festLabel = 'mb-1.5 block text-sm font-medium text-ink';
export const festMuted = (_dark?: boolean) => 'text-ink-3';
export const festGhostButton = (_dark?: boolean) => secondary;
export const festPrimaryButton = primary;
export const festDangerButton = `${button} bg-rose-600 text-white hover:bg-rose-700`;
export const festTableHead = (_dark?: boolean) => 'border-b border-line bg-surface-2/60 text-xs font-medium text-ink-3';
export const festDivide = (_dark?: boolean) => rows;
export const festRowHover = (_dark?: boolean) => 'hover:bg-surface-2/60';
export const festTab = (active: boolean, _dark?: boolean) =>
  `flex h-10 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-medium ${active ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`;
export const festChip = (active: boolean, _dark?: boolean) =>
  `h-8 whitespace-nowrap rounded-lg border px-3 text-sm font-medium ${active ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line-strong text-ink-2 hover:bg-surface-2'}`;
