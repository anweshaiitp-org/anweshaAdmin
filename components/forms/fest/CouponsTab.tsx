'use client';

import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiLock, FiPlus, FiPower, FiTrash2 } from 'react-icons/fi';
import type { Coupon } from '@/types/fest';
import { ROWS, usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
import { deleteCoupon, fetchCoupons, updateCoupon } from '@/lib/festService';
import { errorMessage, formatINR, formatIST, isPast } from '@/lib/festFormat';
import { useFestResource } from '@/hooks/useFestResource';
import IconButton from '@/components/ui/IconButton';
import Meter from '@/components/ui/Meter';
import { EmptyState, ErrorState, NoAccess } from '@/components/ui/States';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import LoadingBlock from '@/components/fest/LoadingBlock';
import { StatusPill, type PillTone } from '@/components/fest/StatusPill';
import { festCard, festDivide, festMuted, festPrimaryButton, festRowHover, festTableHead } from '@/components/fest/styles';
import CouponFormModal from './CouponFormModal';

interface CouponsTabProps {
  formId: string;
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

function CouponRow({ coupon, busy, onEdit, onToggle, onDelete }: { coupon: Coupon; busy: boolean; onEdit: () => void; onToggle: () => void; onDelete: () => void }) {
  const state = couponState(coupon);
  return (
    <tr className={festRowHover()}>
      <td className="py-3 px-4 align-top">
        <div className="font-mono font-semibold">{coupon.code}</div>
        {coupon.description && <div className={`text-xs max-w-[220px] ${festMuted()}`}>{coupon.description}</div>}
      </td>
      <td className="py-3 px-4 align-top text-sm font-semibold">{discountLabel(coupon)}</td>
      <td className="py-3 px-4 align-top">
        <Meter used={coupon.used_count} total={coupon.max_uses} label="Uses" />
      </td>
      <td className={`py-3 px-4 align-top text-xs ${festMuted()}`}>
        <div>From {formatIST(coupon.valid_from, 'now')}</div>
        <div>Until {formatIST(coupon.valid_until, 'no end')}</div>
      </td>
      <td className="py-3 px-4 align-top text-xs">
        {coupon.allowed_email_domain ? (
          <span className="inline-flex items-center gap-1 font-mono text-ink-2"><FiLock size={11} /> @{coupon.allowed_email_domain}</span>
        ) : (
          <span className={festMuted()}>Any email</span>
        )}
      </td>
      <td className="py-3 px-4 align-top">
        <StatusPill tone={state.tone} label={state.label} />
      </td>
      <td className="py-3 px-4 align-top">
        <div className="flex justify-end">
          <IconButton icon={FiEdit2} label="Edit" tone="plain" onClick={onEdit} disabled={busy} />
          <IconButton icon={FiPower} label={coupon.is_active ? 'Switch off' : 'Switch on'} tone="plain" onClick={onToggle} disabled={busy} />
          <IconButton icon={FiTrash2} label="Delete" tone="danger" onClick={onDelete} disabled={busy} />
        </div>
      </td>
    </tr>
  );
}

export default function CouponsTab({ formId, canManage }: CouponsTabProps) {
  const loader = useCallback(async () => (await fetchCoupons(formId)).coupons, [formId]);
  const { data, loading, error, reload, setData } = useFestResource<Coupon[]>(loader, canManage, 'Failed to load coupons');
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [size, setSize] = useRows();
  const list = usePaged(data || [], size, { name: 'coupons' });

  if (!canManage) return <NoAccess permission="fest:manage" />;
  if (loading && !data) return <LoadingBlock label="Loading coupons" />;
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
        <p className={`text-xs ${festMuted()}`}>
          Coupons apply to this group form only. Share them with the leader, or add one to the share link.
        </p>
        <div className="flex shrink-0 gap-2">
          {coupons.length > ROWS[0] && <RowsSelect value={size} onChange={setSize} />}
          <button type="button" onClick={() => setEditing('new')} className={festPrimaryButton}>
            <FiPlus size={16} /> New coupon
          </button>
        </div>
      </div>

      <div className={`overflow-hidden ${festCard()}`}>
        {coupons.length === 0 ? (
          <EmptyState title="No coupons yet">A coupon gives this group a discount.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={festTableHead()}>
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
              <tbody className={festDivide()}>
                {list.shown.map((coupon) => (
                  <CouponRow
                    key={coupon.code}
                    coupon={coupon}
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

      <Pager {...list.pager} />

      {editing && (
        <CouponFormModal formId={formId} coupon={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={upsert} />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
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
