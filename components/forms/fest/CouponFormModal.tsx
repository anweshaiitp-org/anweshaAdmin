'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiRefreshCw, FiTag, FiX } from 'react-icons/fi';
import type { Coupon } from '@/types/fest';
import { createCoupon, updateCoupon } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import { festInput, festLabel, festMuted, festPrimaryButton } from '@/components/fest/styles';
import { couponPayload, couponToDraft, emptyCouponDraft, validateCoupon, type CouponDraft } from './couponDraft';

interface CouponFormModalProps {
  formId: string;
  coupon: Coupon | null;
  dark: boolean;
  onClose: () => void;
  onSaved: (coupon: Coupon) => void;
}

const CLEARABLE: { key: keyof CouponDraft; label: string }[] = [
  { key: 'description', label: 'description' },
  { key: 'max_discount', label: 'maximum discount' },
  { key: 'valid_from', label: 'start date' },
  { key: 'valid_until', label: 'end date' },
  { key: 'allowed_email_domain', label: 'email domain' }
];

function FieldError({ message, hint, dark }: { message?: string; hint?: string; dark: boolean }) {
  if (message) return <p className="text-xs font-semibold text-rose-500 mt-1">{message}</p>;
  if (hint) return <p className={`text-[11px] mt-1 ${festMuted(dark)}`}>{hint}</p>;
  return null;
}

export default function CouponFormModal({ formId, coupon, dark, onClose, onSaved }: CouponFormModalProps) {
  const creating = !coupon;
  const original = useMemo(() => (coupon ? couponToDraft(coupon) : emptyCouponDraft()), [coupon]);
  const [draft, setDraft] = useState<CouponDraft>(original);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const errors = useMemo(() => validateCoupon(draft, coupon?.used_count || 0, creating), [draft, coupon, creating]);
  const visible = showErrors ? errors : {};
  const cleared = creating ? [] : CLEARABLE.filter(({ key }) => String(original[key]).trim() && !String(draft[key]).trim());
  const input = (invalid?: string) => festInput(dark, { invalid: Boolean(invalid) });
  const patch = (update: Partial<CouponDraft>) => setDraft((current) => ({ ...current, ...update }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const payload = couponPayload(draft, formId, creating);
      const res = creating ? await createCoupon(payload) : await updateCoupon(coupon.code, payload);
      onSaved(res.coupon);
      toast.success(creating ? `Coupon ${res.coupon.code} created` : 'Coupon updated');
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save coupon'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <form
        onSubmit={submit}
        className={`w-full max-w-xl my-8 rounded-2xl border shadow-2xl ${dark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
      >
        <div className={`flex items-center justify-between px-6 py-4 border-b ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FiTag className="text-violet-500" /> {creating ? 'New coupon' : `Edit ${coupon.code}`}
          </h3>
          <button type="button" onClick={onClose} disabled={saving} className="p-1 text-gray-400 hover:text-gray-200 cursor-pointer" title="Close">
            <FiX size={20} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {creating && (
            <div>
              <label className={festLabel}>Code *</label>
              <input
                value={draft.code}
                maxLength={24}
                onChange={(event) => patch({ code: event.target.value.toUpperCase().replace(/\s/g, '') })}
                placeholder="e.g. NITP25"
                className={`${input(visible.code)} font-mono uppercase`}
              />
              <FieldError dark={dark} message={visible.code} hint="4 to 24 letters, numbers, - or _. Cannot be changed later." />
            </div>
          )}

          <div>
            <label className={festLabel}>Description</label>
            <input value={draft.description} maxLength={200} onChange={(event) => patch({ description: event.target.value })} placeholder="Internal note or what the leader sees" className={input()} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={festLabel}>Type</label>
              <select value={draft.discount_type} onChange={(event) => patch({ discount_type: event.target.value as CouponDraft['discount_type'] })} className={input()}>
                <option value="PERCENT">Percentage</option>
                <option value="FLAT">Flat amount</option>
              </select>
            </div>
            <div>
              <label className={festLabel}>{draft.discount_type === 'PERCENT' ? 'Discount %' : 'Discount ₹'}</label>
              <input type="number" min={0} step="any" value={draft.discount_value} onChange={(event) => patch({ discount_value: event.target.value })} className={input(visible.discount_value)} />
              <FieldError dark={dark} message={visible.discount_value} />
            </div>
            {draft.discount_type === 'PERCENT' && (
              <div>
                <label className={festLabel}>Max discount ₹</label>
                <input type="number" min={0} value={draft.max_discount} onChange={(event) => patch({ max_discount: event.target.value })} placeholder="No cap" className={input(visible.max_discount)} />
                <FieldError dark={dark} message={visible.max_discount} />
              </div>
            )}
          </div>
          <p className={`text-[11px] -mt-2 ${festMuted(dark)}`}>Applied once to the gross total of a checkout (event fees, passes and beds).</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={festLabel}>Max uses *</label>
              <input type="number" min={Math.max(1, coupon?.used_count || 0)} value={draft.max_uses} onChange={(event) => patch({ max_uses: event.target.value })} className={input(visible.max_uses)} />
              <FieldError dark={dark} message={visible.max_uses} hint={coupon ? `Used ${coupon.used_count} time${coupon.used_count === 1 ? '' : 's'} so far.` : 'Each checkout counts as one use.'} />
            </div>
            <div>
              <label className={festLabel}>Email domain lock</label>
              <input value={draft.allowed_email_domain} onChange={(event) => patch({ allowed_email_domain: event.target.value })} placeholder="e.g. nitp.ac.in" className={input(visible.allowed_email_domain)} />
              <FieldError dark={dark} message={visible.allowed_email_domain} hint="Only payers with this email domain can use it." />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={festLabel}>Valid from (IST)</label>
              <input type="datetime-local" value={draft.valid_from} onChange={(event) => patch({ valid_from: event.target.value })} className={input()} />
            </div>
            <div>
              <label className={festLabel}>Valid until (IST)</label>
              <input type="datetime-local" value={draft.valid_until} onChange={(event) => patch({ valid_until: event.target.value })} className={input(visible.valid_until)} />
              <FieldError dark={dark} message={visible.valid_until} />
            </div>
          </div>

          <ToggleSwitch label="Active" description="Inactive coupons are rejected at checkout." isDark={dark} size="sm" checked={draft.is_active} onChange={(checked) => patch({ is_active: checked })} />

          {cleared.length > 0 && (
            <p className="flex items-start gap-2 text-xs font-medium text-amber-500">
              <FiAlertTriangle size={13} className="mt-0.5 shrink-0" />
              The server keeps the previous {cleared.map(({ label }) => label).join(', ')} when a field is emptied. Enter a new value, or create a new coupon to remove it.
            </p>
          )}
        </div>

        <div className={`flex justify-end gap-3 px-6 py-4 border-t ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
          <button type="button" onClick={onClose} disabled={saving} className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={festPrimaryButton}>
            {saving && <FiRefreshCw className="animate-spin" size={14} />}
            {saving ? 'Saving…' : creating ? 'Create coupon' : 'Save coupon'}
          </button>
        </div>
      </form>
    </div>
  );
}
