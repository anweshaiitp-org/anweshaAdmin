import type { PaymentCategory, PaymentLinkSetting, PaymentRouting, PaymentRoutingUpdate } from '@/types/externalPayments';
import { PAYMENT_CATEGORIES, PAYMENT_INSTRUCTIONS_LIMIT, paymentLinkError } from '@/lib/paymentLinks';

export interface CategoryDraft {
  url: string;
  instructions: string;
}

export type PaymentLinksDraft = Record<PaymentCategory, CategoryDraft>;

export interface CategoryErrors {
  url?: string;
  instructions?: string;
}

export type PaymentLinksErrors = Partial<Record<PaymentCategory, CategoryErrors>>;

export const toDraft = (routing: PaymentRouting): PaymentLinksDraft =>
  PAYMENT_CATEGORIES.reduce((draft, category) => {
    const link = routing.links[category];
    draft[category] = { url: link?.url || '', instructions: link?.instructions || '' };
    return draft;
  }, {} as PaymentLinksDraft);

export const validateDraft = (draft: PaymentLinksDraft): PaymentLinksErrors => {
  const errors: PaymentLinksErrors = {};
  PAYMENT_CATEGORIES.forEach((category) => {
    const entry: CategoryErrors = {};
    const urlError = paymentLinkError(draft[category].url);
    if (urlError) entry.url = urlError;
    if (draft[category].instructions.trim().length > PAYMENT_INSTRUCTIONS_LIMIT) {
      entry.instructions = `Keep it within ${PAYMENT_INSTRUCTIONS_LIMIT} characters`;
    }
    if (entry.url || entry.instructions) errors[category] = entry;
  });
  return errors;
};

export const usesExternalLink = (entry: CategoryDraft) => entry.url.trim() !== '';

export const toPayload = (draft: PaymentLinksDraft): PaymentRoutingUpdate => ({
  links: PAYMENT_CATEGORIES.reduce((links, category) => {
    const url = draft[category].url.trim();
    const instructions = draft[category].instructions.trim();
    links[category] = url && instructions ? { url, instructions } : { url };
    return links;
  }, {} as Record<PaymentCategory, PaymentLinkSetting>)
});
