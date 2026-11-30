'use client';

import React, { useCallback } from 'react';
import { FiTag } from 'react-icons/fi';
import type { Coupon } from '@/types/fest';
import { fetchCoupons } from '@/lib/festService';
import { useFestResource } from '@/hooks/useFestResource';
import { isPast } from '@/lib/festFormat';

interface CouponLinkPickerProps {
  formId: string;
  isDark: boolean;
  value: string;
  onChange: (code: string) => void;
}

const couponProblem = (coupon: Coupon) => {
  if (!coupon.is_active) return 'inactive';
  if (coupon.used_count >= coupon.max_uses) return 'used up';
  if (isPast(coupon.valid_until)) return 'expired';
  return '';
};

export default function CouponLinkPicker({ formId, isDark, value, onChange }: CouponLinkPickerProps) {
  const loader = useCallback(async () => (await fetchCoupons(formId)).coupons, [formId]);
  const { data, loading, error } = useFestResource<Coupon[]>(loader, true, 'Could not load coupons');
  const coupons = data || [];

  return (
    <div className="mt-5">
      <label className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
        <FiTag size={12} /> Pre-fill a coupon (optional)
      </label>
      <select
        value={value}
        disabled={loading || Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
          isDark ? 'bg-gray-900 border-gray-700 text-gray-200' : 'bg-gray-50 border-gray-300 text-gray-800'
        }`}
      >
        <option value="">{loading ? 'Loading coupons…' : error ? 'Coupons unavailable' : coupons.length ? 'No coupon' : 'No coupons for this form'}</option>
        {coupons.map((coupon) => {
          const problem = couponProblem(coupon);
          return (
            <option key={coupon.code} value={coupon.code} disabled={Boolean(problem)}>
              {coupon.code} · {coupon.discount_type === 'PERCENT' ? `${coupon.discount_value}% off` : `₹${coupon.discount_value} off`}
              {problem ? ` (${problem})` : ` · ${coupon.max_uses - coupon.used_count} left`}
            </option>
          );
        })}
      </select>
      <p className={`text-[11px] mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
        Adds <span className="font-mono">?coupon=CODE</span> to the link so the leader&apos;s checkout starts with the coupon applied.
      </p>
    </div>
  );
}
