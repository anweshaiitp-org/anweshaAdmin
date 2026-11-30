'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiExternalLink, FiHome, FiRotateCcw, FiSlash, FiTag, FiUser } from 'react-icons/fi';
import type { EntitlementLookup, EntitlementView } from '@/types/fest';
import { ACCOMMODATION_LABELS, CHANNEL_LABELS, GENDER_LABELS } from '@/lib/festConstants';
import { restorePass, revokePass } from '@/lib/festService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import ConfirmDialog from '../ConfirmDialog';
import { EntitlementPill } from '../StatusPill';
import { festCard, festInner, festMuted } from '../styles';

interface EntitlementCardProps {
  lookup: EntitlementLookup;
  userId: string;
  dark: boolean;
  canManage: boolean;
  onChange: (entitlement: EntitlementView) => void;
  onOpenOrder: (orderId: string) => void;
}

function Row({ label, value, dark }: { label: string; value: React.ReactNode; dark: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <span className={festMuted(dark)}>{label}</span>
      <span className="font-medium text-right break-all">{value || '—'}</span>
    </div>
  );
}

function OrderLink({ orderId, onOpen }: { orderId?: string; onOpen: (orderId: string) => void }) {
  if (!orderId) return <>—</>;
  return (
    <button type="button" onClick={() => onOpen(orderId)} className="font-mono text-xs text-violet-500 hover:underline cursor-pointer">
      {orderId}
    </button>
  );
}

export default function EntitlementCard({ lookup, userId, dark, canManage, onChange, onOpenOrder }: EntitlementCardProps) {
  const [action, setAction] = useState<'revoke' | 'restore' | null>(null);
  const [busy, setBusy] = useState(false);
  const { entitlement, user } = lookup;
  const pass = entitlement?.pass || null;
  const stay = entitlement?.accommodation || null;

  const run = async () => {
    if (!action) return;
    setBusy(true);
    try {
      const res = action === 'revoke' ? await revokePass(userId) : await restorePass(userId);
      onChange(res.entitlement);
      toast.success(action === 'revoke' ? 'Pass revoked. The gate will deny entry.' : 'Pass restored');
      setAction(null);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not update the pass'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`p-5 space-y-5 ${festCard(dark)}`}>
      <div className="flex items-start gap-3">
        <div className="p-3 rounded-2xl bg-violet-500/10 text-violet-500 shrink-0">
          <FiUser size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold truncate">{user?.full_name || 'Unknown user'}</h2>
          <p className={`text-xs ${festMuted(dark)}`}>
            <span className="font-mono text-violet-500">{user?.anwesha_id || entitlement?.anwesha_id || '—'}</span>
            {user?.email_id ? ` · ${user.email_id}` : ''}
            {user?.college_name ? ` · ${user.college_name}` : ''}
          </p>
          <p className={`text-[11px] font-mono mt-0.5 ${festMuted(dark)}`}>{userId}</p>
        </div>
        <Link href={`/admin/users/${encodeURIComponent(userId)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-violet-500 hover:underline shrink-0">
          <FiExternalLink size={12} /> Profile
        </Link>
      </div>

      {!entitlement ? (
        <div className={`p-6 text-center ${festInner(dark)}`}>
          <p className="text-sm font-semibold">No fest pass or accommodation</p>
          <p className={`text-xs mt-1 ${festMuted(dark)}`}>This person has not bought a pass and is not on a paid group or contingent order.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-4 ${festInner(dark)}`}>
            <div className="flex items-center justify-between mb-2">
              <p className="flex items-center gap-2 text-sm font-bold"><FiTag size={14} className="text-violet-500" /> Pass</p>
              <EntitlementPill status={pass?.status} />
            </div>
            {pass ? (
              <>
                <Row dark={dark} label="Type" value={pass.label} />
                <Row dark={dark} label="Valid on" value={pass.valid_days.map((day) => `Day ${day}`).join(', ')} />
                <Row dark={dark} label="Order" value={<OrderLink orderId={pass.order_id} onOpen={onOpenOrder} />} />
              </>
            ) : (
              <p className={`text-sm ${festMuted(dark)}`}>No pass</p>
            )}
          </div>
          <div className={`p-4 ${festInner(dark)}`}>
            <div className="flex items-center justify-between mb-2">
              <p className="flex items-center gap-2 text-sm font-bold"><FiHome size={14} className="text-violet-500" /> Accommodation</p>
              <EntitlementPill status={stay?.status} />
            </div>
            {stay ? (
              <>
                <Row dark={dark} label="Variant" value={ACCOMMODATION_LABELS[stay.variant]} />
                <Row dark={dark} label="Room" value={stay.room_number} />
                <Row dark={dark} label="Gender" value={stay.gender ? GENDER_LABELS[stay.gender] : undefined} />
                <Row dark={dark} label="Order" value={<OrderLink orderId={stay.order_id} onOpen={onOpenOrder} />} />
              </>
            ) : (
              <p className={`text-sm ${festMuted(dark)}`}>No bed booked</p>
            )}
          </div>
          <div className={`md:col-span-2 p-4 ${festInner(dark)}`}>
            <Row dark={dark} label="Source" value={CHANNEL_LABELS[entitlement.source] || entitlement.source} />
            {entitlement.form_id && (
              <Row
                dark={dark}
                label="Registration form"
                value={
                  <Link href={`/admin/forms/${encodeURIComponent(entitlement.form_id)}`} className="font-mono text-xs text-violet-500 hover:underline">
                    {entitlement.form_id}
                  </Link>
                }
              />
            )}
            <Row dark={dark} label="Last updated" value={formatIST(entitlement.updated_at)} />
          </div>
        </div>
      )}

      {canManage && pass && (pass.status === 'ACTIVE' || pass.status === 'REVOKED') && (
        <div className="flex justify-end">
          {pass.status === 'ACTIVE' ? (
            <button
              type="button"
              onClick={() => setAction('revoke')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 cursor-pointer"
            >
              <FiSlash size={15} /> Revoke pass
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAction('restore')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <FiRotateCcw size={15} /> Restore pass
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={action !== null}
        dark={dark}
        tone={action === 'revoke' ? 'danger' : 'primary'}
        title={action === 'revoke' ? 'Revoke this pass?' : 'Restore this pass?'}
        confirmLabel={action === 'revoke' ? 'Revoke pass' : 'Restore pass'}
        busy={busy}
        onConfirm={run}
        onCancel={() => !busy && setAction(null)}
        message={
          action === 'revoke'
            ? 'The gate will deny entry with PASS_REVOKED until the pass is restored. Payments are not refunded automatically.'
            : 'The pass becomes active again and the gate will admit this person on valid days.'
        }
      />
    </section>
  );
}
