'use client';

import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { FiAlertTriangle } from 'react-icons/fi';
import type { Coupon } from '@/types/fest';
import { createCoupon, updateCoupon } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import Dialog from '@/components/ui/Dialog';
import { primary, secondary } from '@/components/ui/styles';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import { festInput, festLabel, festMuted } from '@/components/fest/styles';
import { couponPayload, couponToDraft, emptyCouponDraft, validateCoupon, type CouponDraft } from './couponDraft';
import Select from '@/components/ui/Select';
import DateField from '@/components/ui/DateField';

interface CouponFormModalProps {
  formId: string;
  coupon: Coupon | null;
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

function FieldError({ message, hint }: { message?: string; hint?: string; }) {
  if (message) return <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1">{message}</p>;
  if (hint) return <p className={`text-xs mt-1 ${festMuted()}`}>{hint}</p>;
  return null;
}

export default function CouponFormModal({ formId, coupon, onClose, onSaved }: CouponFormModalProps) {
  const creating = !coupon;
  const original = useMemo(() => (coupon ? couponToDraft(coupon) : emptyCouponDraft()), [coupon]);
  const [draft, setDraft] = useState<CouponDraft>(original);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const errors = useMemo(() => validateCoupon(draft, coupon?.used_count || 0, creating), [draft, coupon, creating]);
  const visible = showErrors ? errors : {};
  const cleared = creating ? [] : CLEARABLE.filter(({ key }) => String(original[key]).trim() && !String(draft[key]).trim());
  const input = (invalid?: string) => festInput(false, { invalid: Boolean(invalid) });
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
    <Dialog
      title={creating ? 'New coupon' : `Edit ${coupon.code}`}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={saving} className={secondary}>Cancel</button>
          <button type="submit" form="coupon" disabled={saving} className={primary}>{saving ? 'Saving' : creating ? 'Create coupon' : 'Save'}</button>
        </>
      }
    >
      <form id="coupon" onSubmit={submit}>
        <div className="space-y-4">
          {creating && (
            <div>
              <label className={`${festLabel} needed`}>Code</label>
              <input aria-required
                value={draft.code}
                maxLength={24}
                onChange={(event) => patch({ code: event.target.value.toUpperCase().replace(/\s/g, '') })}
                placeholder="e.g. NITP25"
                className={`${input(visible.code)} font-mono`}
              />
              <FieldError message={visible.code} hint="4 to 24 letters, numbers, - or _. Cannot be changed later." />
            </div>
          )}

          <div>
            <label className={festLabel}>Description</label>
            <input value={draft.description} maxLength={200} onChange={(event) => patch({ description: event.target.value })} placeholder="Internal note or what the leader sees" className={input()} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={festLabel}>Type</label>
              <Select value={draft.discount_type} onChange={(event) => patch({ discount_type: event.target.value as CouponDraft['discount_type'] })} className="w-full">
                <option value="PERCENT">Percentage</option>
                <option value="FLAT">Flat amount</option>
              </Select>
            </div>
            <div>
              <label className={`${festLabel} needed`}>{draft.discount_type === 'PERCENT' ? 'Discount %' : 'Discount ₹'}</label>
              <input aria-required type="number" min={0} step="any" value={draft.discount_value} onChange={(event) => patch({ discount_value: event.target.value })} className={input(visible.discount_value)} />
              <FieldError message={visible.discount_value} />
            </div>
            {draft.discount_type === 'PERCENT' && (
              <div>
                <label className={festLabel}>Max discount ₹</label>
                <input type="number" min={0} value={draft.max_discount} onChange={(event) => patch({ max_discount: event.target.value })} placeholder="No cap" className={input(visible.max_discount)} />
                <FieldError message={visible.max_discount} />
              </div>
            )}
          </div>
          <p className={`text-xs -mt-2 ${festMuted()}`}>Applied once to the gross total of a checkout (event fees, passes and beds).</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`${festLabel} needed`}>Max uses</label>
              <input aria-required type="number" min={Math.max(1, coupon?.used_count || 0)} value={draft.max_uses} onChange={(event) => patch({ max_uses: event.target.value })} className={input(visible.max_uses)} />
              <FieldError message={visible.max_uses} hint={coupon ? `Used ${coupon.used_count} time${coupon.used_count === 1 ? '' : 's'} so far.` : 'Each checkout counts as one use.'} />
            </div>
            <div>
              <label className={festLabel}>Email domain lock</label>
              <input value={draft.allowed_email_domain} onChange={(event) => patch({ allowed_email_domain: event.target.value })} placeholder="e.g. nitp.ac.in" className={input(visible.allowed_email_domain)} />
              <FieldError message={visible.allowed_email_domain} hint="Only payers with this email domain can use it." />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={festLabel}>Valid from (IST)</label>
              <DateField time value={draft.valid_from} onChange={(event) => patch({ valid_from: event.target.value })} />
            </div>
            <div>
              <label className={festLabel}>Valid until (IST)</label>
              <DateField time defaultTime="23:59" value={draft.valid_until} onChange={(event) => patch({ valid_until: event.target.value })} invalid={Boolean(visible.valid_until)} />
              <FieldError message={visible.valid_until} />
            </div>
          </div>

          <ToggleSwitch label="Active" description="Inactive coupons are rejected at checkout." size="sm" checked={draft.is_active} onChange={(checked) => patch({ is_active: checked })} />

          {cleared.length > 0 && (
            <p className="flex items-start gap-2 text-xs font-medium text-amber-700 dark:text-amber-300">
              <FiAlertTriangle size={13} className="mt-0.5 shrink-0" />
              The server keeps the previous {cleared.map(({ label }) => label).join(', ')} when a field is emptied. Enter a new value, or create a new coupon to remove it.
            </p>
          )}
        </div>
      </form>
    </Dialog>
  );
}
