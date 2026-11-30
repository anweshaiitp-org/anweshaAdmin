import type { Coupon, CouponDiscountType, CouponPayload } from '@/types/fest';
import { istInputToIso, isoToIstInput } from '@/lib/festFormat';

export interface CouponDraft {
  code: string;
  description: string;
  discount_type: CouponDiscountType;
  discount_value: string;
  max_discount: string;
  max_uses: string;
  valid_from: string;
  valid_until: string;
  allowed_email_domain: string;
  is_active: boolean;
}

export type CouponErrors = Partial<Record<keyof CouponDraft, string>>;

const CODE_PATTERN = /^[A-Z0-9_-]{4,24}$/;
const DOMAIN_PATTERN = /^[a-z0-9.-]+\.[a-z]{2,}$/;

export const emptyCouponDraft = (): CouponDraft => ({
  code: '',
  description: '',
  discount_type: 'PERCENT',
  discount_value: '10',
  max_discount: '',
  max_uses: '50',
  valid_from: '',
  valid_until: '',
  allowed_email_domain: '',
  is_active: true
});

export const couponToDraft = (coupon: Coupon): CouponDraft => ({
  code: coupon.code,
  description: coupon.description || '',
  discount_type: coupon.discount_type,
  discount_value: String(coupon.discount_value),
  max_discount: coupon.max_discount !== undefined ? String(coupon.max_discount) : '',
  max_uses: String(coupon.max_uses),
  valid_from: isoToIstInput(coupon.valid_from),
  valid_until: isoToIstInput(coupon.valid_until),
  allowed_email_domain: coupon.allowed_email_domain || '',
  is_active: coupon.is_active
});

export const normalizeDomain = (value: string) => value.trim().toLowerCase().replace(/^@/, '');

export const validateCoupon = (draft: CouponDraft, usedCount: number, creating: boolean): CouponErrors => {
  const errors: CouponErrors = {};
  if (creating && !CODE_PATTERN.test(draft.code.trim().toUpperCase())) errors.code = '4 to 24 letters, numbers, - or _';
  const value = Number(draft.discount_value);
  if (!Number.isFinite(value) || value <= 0) errors.discount_value = 'Enter a discount above 0';
  else if (draft.discount_type === 'PERCENT' && value > 100) errors.discount_value = 'A percentage cannot exceed 100';
  if (draft.discount_type === 'PERCENT' && draft.max_discount.trim() && (!Number.isFinite(Number(draft.max_discount)) || Number(draft.max_discount) < 0)) {
    errors.max_discount = 'Enter 0 or more, or leave empty';
  }
  const uses = Number(draft.max_uses);
  if (!Number.isInteger(uses) || uses < 1) errors.max_uses = 'Enter a whole number of at least 1';
  else if (uses < usedCount) errors.max_uses = `Already used ${usedCount} times`;
  if (draft.valid_from && draft.valid_until && istInputToIso(draft.valid_until) <= istInputToIso(draft.valid_from)) {
    errors.valid_until = 'Must be after the start';
  }
  const domain = normalizeDomain(draft.allowed_email_domain);
  if (domain && !DOMAIN_PATTERN.test(domain)) errors.allowed_email_domain = 'Use a domain like nitp.ac.in';
  return errors;
};

export const couponPayload = (draft: CouponDraft, formId: string, creating: boolean): CouponPayload => ({
  ...(creating ? { code: draft.code.trim().toUpperCase(), form_id: formId } : {}),
  description: draft.description.trim(),
  discount_type: draft.discount_type,
  discount_value: Number(draft.discount_value),
  max_discount: draft.discount_type === 'PERCENT' && draft.max_discount.trim() ? Number(draft.max_discount) : null,
  max_uses: Number(draft.max_uses),
  valid_from: draft.valid_from ? istInputToIso(draft.valid_from) : null,
  valid_until: draft.valid_until ? istInputToIso(draft.valid_until) : null,
  allowed_email_domain: normalizeDomain(draft.allowed_email_domain),
  is_active: draft.is_active
});
