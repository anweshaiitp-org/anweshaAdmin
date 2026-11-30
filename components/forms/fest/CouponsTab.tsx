'use client';

import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiLock, FiPlus, FiPower, FiTag, FiTrash2 } from 'react-icons/fi';
import type { Coupon } from '@/types/fest';
import { deleteCoupon, fetchCoupons, updateCoupon } from '@/lib/festService';
import { errorMessage, formatINR, formatIST, isPast } from '@/lib/festFormat';
import { useFestResource } from '@/hooks/useFestResource';
import ErrorState from '@/components/events/ErrorState';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import LoadingBlock from '@/components/fest/LoadingBlock';
import { StatusPill, type PillTone } from '@/components/fest/StatusPill';
import { festCard, festDivide, festMuted, festPrimaryButton, festRowHover, festTableHead } from '@/components/fest/styles';
import CouponFormModal from './CouponFormModal';

interface CouponsTabProps {
  formId: string;
  dark: boolean;
  canManage: boolean;
}

const couponState = (coupon: Coupon): { tone: PillTone; label: string } => {
  if (!coupon.is_active) return { tone: 'gray', label: 'Inactive' };
  if (coupon.used_count >= coupon.max_uses) return { tone: 'rose', label: 'Used up' };
  if (isPast(coupon.valid_until)) return { tone: 'rose', label: 'Expired' };
  if (coupon.valid_from && !isPast(coupon.valid_from)) return { tone: 'sky', label: 'Scheduled' };
  return { tone: 'emerald', label: 'Live' };
};

const discountLabel = (coupon: Coupon) =>
  coupon.discount_type === 'PERCENT'
    ? `${coupon.discount_value}% off${coupon.max_discount !== undefined ? ` (max ${formatINR(coupon.max_discount)})` : ''}`
    : `${formatINR(coupon.discount_value)} off`;

const ICON_BUTTON = 'p-2 rounded-lg border transition-colors cursor-pointer disabled:opacity-50';

function CouponRow({ coupon, dark, busy, onEdit, onToggle, onDelete }: { coupon: Coupon; dark: boolean; busy: boolean; onEdit: () => void; onToggle: () => void; onDelete: () => void }) {
  const state = couponState(coupon);
  const pct = Math.min(100, Math.round((coupon.used_count / Math.max(1, coupon.max_uses)) * 100));
  return (
    <tr className={festRowHover(dark)}>
      <td className="py-3 px-4 align-top">
        <div className="font-mono font-bold">{coupon.code}</div>
        {coupon.description && <div className={`text-xs max-w-[220px] ${festMuted(dark)}`}>{coupon.description}</div>}
      </td>
      <td className="py-3 px-4 align-top text-sm font-semibold">{discountLabel(coupon)}</td>
      <td className="py-3 px-4 align-top">
        <div className="w-28">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold tabular-nums">{coupon.used_count} / {coupon.max_uses}</span>
            <span className={festMuted(dark)}>{pct}%</span>
          </div>
          <div className={`h-1.5 rounded-full overflow-hidden ${dark ? 'bg-gray-700' : 'bg-gray-200'}`}>
            <div className={`h-full ${pct >= 100 ? 'bg-rose-500' : 'bg-violet-500'}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      </td>
      <td className={`py-3 px-4 align-top text-xs ${festMuted(dark)}`}>
        <div>From {formatIST(coupon.valid_from, 'now')}</div>
        <div>Until {formatIST(coupon.valid_until, 'no end')}</div>
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {coupon.allowed_email_domain ? (
          <span className="inline-flex items-center gap-1 font-mono text-violet-500"><FiLock size={11} /> @{coupon.allowed_email_domain}</span>
        ) : (
          <span className={festMuted(dark)}>Any email</span>
        )}
      </td>
      <td className="py-3 px-4 align-top">
        <StatusPill tone={state.tone} label={state.label} />
      </td>
      <td className="py-3 px-4 align-top">
        <div className="flex justify-end gap-1.5">
          <button type="button" onClick={onEdit} disabled={busy} title="Edit" className={`${ICON_BUTTON} ${dark ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-100'}`}>
            <FiEdit2 size={14} />
          </button>
          <button
            type="button"
            onClick={onToggle}
            disabled={busy}
            title={coupon.is_active ? 'Deactivate' : 'Activate'}
            className={`${ICON_BUTTON} ${coupon.is_active ? 'border-amber-500/30 text-amber-500 hover:bg-amber-500/10' : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10'}`}
          >
            <FiPower size={14} />
          </button>
          <button type="button" onClick={onDelete} disabled={busy} title="Delete" className={`${ICON_BUTTON} border-rose-500/30 text-rose-500 hover:bg-rose-500/10`}>
            <FiTrash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function CouponsTab({ formId, dark, canManage }: CouponsTabProps) {
  const loader = useCallback(async () => (await fetchCoupons(formId)).coupons, [formId]);
  const { data, loading, error, reload, setData } = useFestResource<Coupon[]>(loader, canManage, 'Failed to load coupons');
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  if (!canManage) {
    return <div className={`p-8 text-center text-sm ${festCard(dark)} ${festMuted(dark)}`}>Only admins can manage coupons.</div>;
  }
  if (loading && !data) return <LoadingBlock label="Loading coupons…" dark={dark} />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const coupons = data || [];
  const upsert = (coupon: Coupon) =>
    setData((current) => {
      const list = current || [];
      return list.some((entry) => entry.code === coupon.code) ? list.map((entry) => (entry.code === coupon.code ? coupon : entry)) : [coupon, ...list];
    });

  const toggle = async (coupon: Coupon) => {
    setBusyCode(coupon.code);
    try {
      const res = await updateCoupon(coupon.code, { is_active: !coupon.is_active });
      upsert(res.coupon);
      toast.success(res.coupon.is_active ? 'Coupon activated' : 'Coupon deactivated');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to update coupon'));
    } finally {
      setBusyCode(null);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusyCode(deleting.code);
    try {
      await deleteCoupon(deleting.code);
      setData((current) => (current || []).filter((entry) => entry.code !== deleting.code));
      toast.success(`Coupon ${deleting.code} deleted`);
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete coupon'));
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className={`text-xs ${festMuted(dark)}`}>
          Coupons apply to this group form only. Share them with the leader, or add one to the share link.
        </p>
        <button type="button" onClick={() => setEditing('new')} className={festPrimaryButton}>
          <FiPlus size={16} /> New coupon
        </button>
      </div>

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {coupons.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <FiTag className="mx-auto mb-3 text-gray-500" size={32} />
            <p className="text-base font-semibold">No coupons yet</p>
            <p className="text-xs mt-1 text-gray-500">Create a coupon to give this group a discount.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={festTableHead(dark)}>
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Used</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Email lock</th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={festDivide(dark)}>
                {coupons.map((coupon) => (
                  <CouponRow
                    key={coupon.code}
                    coupon={coupon}
                    dark={dark}
                    busy={busyCode === coupon.code}
                    onEdit={() => setEditing(coupon)}
                    onToggle={() => void toggle(coupon)}
                    onDelete={() => setDeleting(coupon)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <CouponFormModal formId={formId} coupon={editing === 'new' ? null : editing} dark={dark} onClose={() => setEditing(null)} onSaved={upsert} />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        dark={dark}
        tone="danger"
        title={`Delete coupon ${deleting?.code || ''}?`}
        confirmLabel="Delete coupon"
        busy={Boolean(deleting && busyCode === deleting.code)}
        confirmDisabled={Boolean(deleting && deleting.used_count > 0)}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
        message={
          deleting && deleting.used_count > 0
            ? `This coupon has been used ${deleting.used_count} time(s), so it cannot be deleted. Deactivate it instead.`
            : 'The code stops working immediately. This cannot be undone.'
        }
      />
    </div>
  );
}
