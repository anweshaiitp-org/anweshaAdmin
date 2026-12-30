import { count } from '@/lib/format';

export type ChartColor = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'good' | 'wait' | 'bad' | 'rest';

/** Colours live in globals.css, one set for each theme. */
export const paint = (color: ChartColor) => (color.startsWith('c') ? `var(--${color})` : `var(--c-${color})`);

export interface Slice { key: string; label: string; value: number; color: ChartColor; /** Written instead of the plain number. */ text?: string; href?: string }

export const totalOf = (slices: Slice[]) => slices.reduce((sum, item) => sum + item.value, 0);
export const textOf = (slice: Slice) => slice.text ?? count(slice.value);

/** 0.4% stays "<1%", so a small part never reads as nothing. */
export const percent = (value: number, total: number) => {
  if (total <= 0 || value <= 0) return '0%';
  const share = (value / total) * 100;
  return share < 1 ? '<1%' : share > 99 && share < 100 ? '>99%' : `${Math.round(share)}%`;
};

const ORDER: ChartColor[] = ['c1', 'c2', 'c3', 'c4', 'c5'];

/**
 * Slices for groups that have no colour of their own. `known` fixes the colour of each group, so it stays the same when the
 * numbers change; new groups follow by name. What is beyond the fifth is added up.
 */
export const slicesOf = (values: Record<string, number> | undefined, known: string[], name: (key: string) => string): Slice[] => {
  const entries = Object.entries(values || {});
  const named = [...known, ...entries.map(([key]) => key).filter((key) => !known.includes(key)).sort()].slice(0, ORDER.length);
  const other = entries.filter(([key]) => !named.includes(key)).reduce((sum, [, value]) => sum + value, 0);
  return [
    ...named.map((key, index): Slice => ({ key, label: name(key), value: values?.[key] || 0, color: ORDER[index] })),
    { key: '_other', label: 'All others', value: other, color: 'rest' as const },
  ].filter((slice) => slice.value > 0);
};
