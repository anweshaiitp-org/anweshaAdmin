import { rupees } from '@/lib/format';
import type { CustomFormDetail } from '@/types/forms';

export interface GroupShare {
  amount: number;
  places: number;
}

/** What each person who joins next gets of the money the group paid. The server calculates it the same way. */
export const groupShare = (form: Partial<Pick<CustomFormDetail, 'prepaid_amount' | 'prepaid_used' | 'max_capacity' | 'current_uses'>>): GroupShare | null => {
  const places = (Number(form.max_capacity) || 0) - (form.current_uses || 0);
  if (!(Number(form.prepaid_amount) > 0) || places < 1) return null;
  const left = Math.max(0, Number(form.prepaid_amount) - (form.prepaid_used || 0));
  return { amount: Math.floor(Math.round(left * 100) / places) / 100, places };
};

export const shareText = ({ amount, places }: GroupShare, joined: boolean) =>
  `${rupees(amount)} each for ${joined ? `the ${places} free` : 'all'} ${places === 1 ? 'place' : 'places'}.${joined ? ' People who joined keep their share.' : ''}`;
