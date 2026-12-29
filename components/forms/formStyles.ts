import { control, hint, label } from '@/components/ui/styles';

/** `dark` is no longer needed: the colours follow the theme by themselves. */
export const formInput = (_dark?: boolean, invalid = false) => `${control} w-full ${invalid ? '!border-rose-500' : ''}`;
export const formLabel = label;
export const formHint = (_dark?: boolean) => hint;
export const formError = 'mt-1 text-xs font-medium text-rose-600 dark:text-rose-400';
