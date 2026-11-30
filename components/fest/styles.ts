interface InputOptions {
  invalid?: boolean;
  icon?: boolean;
}

export const festInput = (dark: boolean, { invalid = false, icon = false }: InputOptions = {}) =>
  `w-full ${icon ? 'pl-10 pr-3.5' : 'px-3.5'} py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-violet-500 disabled:opacity-60 disabled:cursor-not-allowed ${
    invalid ? 'border-rose-500' : dark ? 'border-gray-700' : 'border-gray-300'
  } ${dark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`;

export const festCard = (dark: boolean) =>
  `rounded-2xl border ${dark ? 'bg-gray-800/80 border-gray-700/60' : 'bg-white border-gray-200 shadow-sm'}`;

export const festInner = (dark: boolean) =>
  `rounded-xl border ${dark ? 'bg-gray-900/60 border-gray-700/60' : 'bg-gray-50 border-gray-200'}`;

export const festLabel = 'block text-xs font-semibold uppercase tracking-wider mb-1.5';

export const festMuted = (dark: boolean) => (dark ? 'text-gray-400' : 'text-gray-500');

export const festGhostButton = (dark: boolean) =>
  `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
    dark ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200' : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
  }`;

export const festPrimaryButton =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md shadow-violet-600/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const festTableHead = (dark: boolean) =>
  `text-xs uppercase font-semibold border-b ${dark ? 'bg-gray-900/60 text-gray-400 border-gray-700' : 'bg-gray-50 text-gray-500 border-gray-200'}`;

export const festDivide = (dark: boolean) => `divide-y ${dark ? 'divide-gray-700/60' : 'divide-gray-100'}`;

export const festRowHover = (dark: boolean) => (dark ? 'hover:bg-gray-700/30' : 'hover:bg-gray-50');

export const festTab = (active: boolean, dark: boolean) =>
  `flex items-center gap-2 pb-3 px-4 font-semibold text-sm border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
    active ? 'border-violet-500 text-violet-500' : `border-transparent ${dark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-800'}`
  }`;

export const festChip = (active: boolean, dark: boolean) =>
  `px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
    active
      ? 'bg-violet-600 text-white shadow'
      : dark
      ? 'bg-gray-900 border border-gray-700 text-gray-400 hover:text-white'
      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
  }`;
