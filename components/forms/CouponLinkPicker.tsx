'use client';

import React, { useCallback } from 'react';
import type { Coupon } from '@/types/fest';
import { fetchCoupons } from '@/lib/festService';
import { useFestResource } from '@/hooks/useFestResource';
import { isPast } from '@/lib/festFormat';
import Field from '@/components/ui/Field';
import { control } from '@/components/ui/styles';

interface CouponLinkPickerProps {
  formId: string;
  value: string;
  onChange: (code: string) => void;
}

const couponProblem = (coupon: Coupon) => {
  if (!coupon.is_active) return 'inactive';
  if (coupon.used_count >= coupon.max_uses) return 'used up';
  if (isPast(coupon.valid_until)) return 'expired';
  return '';
};

export default function CouponLinkPicker({ formId, value, onChange }: CouponLinkPickerProps) {
  const loader = useCallback(async () => (await fetchCoupons(formId)).coupons, [formId]);
  const { data, loading, error } = useFestResource<Coupon[]>(loader, true, 'Could not load coupons');
  const coupons = data || [];

  return (
    <Field title="Coupon in the link" hint="The leader's checkout then starts with it applied.">
      <select value={value} disabled={loading || Boolean(error)} onChange={(event) => onChange(event.target.value)} className={`${control} w-full`}>
        <option value="">{loading ? 'Loading' : error ? 'Coupons could not be loaded' : coupons.length ? 'No coupon' : 'This form has no coupons'}</option>
        {coupons.map((coupon) => {
          const problem = couponProblem(coupon);
          return (
            <option key={coupon.code} value={coupon.code} disabled={Boolean(problem)}>
              {`${coupon.code}, ${coupon.discount_type === 'PERCENT' ? `${coupon.discount_value}% off` : `₹${coupon.discount_value} off`} (${problem || `${coupon.max_uses - coupon.used_count} left`})`}
            </option>
          );
        })}
      </select>
    </Field>
  );
}
