export const formInput = (dark: boolean, invalid = false) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-amber-500 disabled:opacity-60 disabled:cursor-not-allowed ${
    invalid ? 'border-rose-500' : dark ? 'border-gray-700' : 'border-gray-300'
  } ${dark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`;

export const formLabel = 'block text-xs font-semibold uppercase tracking-wider mb-1.5';

export const formHint = (dark: boolean) => `text-[11px] mt-1 ${dark ? 'text-gray-400' : 'text-gray-500'}`;

export const formError = 'text-xs font-semibold text-rose-500 mt-1';

export const formSection = (dark: boolean) =>
  `p-5 rounded-2xl border space-y-4 ${dark ? 'bg-gray-800/80 border-gray-700/60' : 'bg-white border-gray-200 shadow-sm'}`;
