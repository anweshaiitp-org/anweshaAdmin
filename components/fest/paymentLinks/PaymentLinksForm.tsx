'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiEye, FiInfo, FiRefreshCw, FiRotateCcw } from 'react-icons/fi';
import type { PaymentCategory, PaymentRouting } from '@/types/externalPayments';
import { savePaymentRouting } from '@/lib/festService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import { PAYMENT_CATEGORIES } from '@/lib/paymentLinks';
import { festCard, festMuted, festPrimaryButton } from '../styles';
import PaymentLinkRow from './PaymentLinkRow';
import { toDraft, toPayload, usesExternalLink, validateDraft, type CategoryDraft, type PaymentLinksDraft } from './paymentLinksDraft';

interface PaymentLinksFormProps {
  routing: PaymentRouting;
  dark: boolean;
  canEdit: boolean;
  onSaved: (routing: PaymentRouting) => void;
}

const PRECEDENCE = [
  { title: 'Item link', detail: 'Set on a workshop, an event, or a group or contingent form.' },
  { title: 'Category link', detail: 'Set on this page for every item in the category.' },
  { title: 'AtomPay', detail: 'Used when neither link is set. This is the default.' }
];

function PrecedenceNote({ dark }: { dark: boolean }) {
  const muted = festMuted(dark);
  return (
    <section className={`p-4 md:p-5 space-y-3 ${festCard(dark)}`}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-violet-500/10 text-violet-500 shrink-0">
          <FiInfo size={16} />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-bold">Which payment page a payer sees</h2>
          <p className={`text-xs leading-relaxed ${muted}`}>
            The first one that is set wins. With a Razorpay link there is no gateway callback: the payer submits their Razorpay payment ID and an admin confirms it under Verify Payments.
          </p>
        </div>
      </div>
      <ol className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {PRECEDENCE.map((step, index) => (
          <li key={step.title} className={`flex items-start gap-2.5 p-3 rounded-xl border ${dark ? 'border-gray-700 bg-gray-900/60' : 'border-gray-200 bg-gray-50'}`}>
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-violet-600 text-white text-[11px] font-bold shrink-0">{index + 1}</span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{step.title}</span>
              <span className={`block text-[11px] ${muted}`}>{step.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function PaymentLinksForm({ routing, dark, canEdit, onSaved }: PaymentLinksFormProps) {
  const initial = useMemo(() => toDraft(routing), [routing]);
  const [draft, setDraft] = useState<PaymentLinksDraft>(initial);
  const [saving, setSaving] = useState(false);

  const errors = useMemo(() => validateDraft(draft), [draft]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(initial), [draft, initial]);
  const externalCount = PAYMENT_CATEGORIES.filter((category) => usesExternalLink(draft[category])).length;
  const disabled = !canEdit || saving;
  const muted = festMuted(dark);

  const change = (category: PaymentCategory, value: CategoryDraft) => setDraft((current) => ({ ...current, [category]: value }));

  const save = async () => {
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted links before saving');
      return;
    }
    setSaving(true);
    try {
      const res = await savePaymentRouting(toPayload(draft));
      onSaved(res.routing);
      setDraft(toDraft(res.routing));
      toast.success('Payment links saved');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save payment links'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!canEdit && (
        <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-semibold flex items-center gap-2">
          <FiEye size={14} /> View only. Only super admins can change payment links.
        </div>
      )}

      <PrecedenceNote dark={dark} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs ${muted}`}>
          <span className="font-semibold">{externalCount}</span> of {PAYMENT_CATEGORIES.length} categories use a Razorpay link.
        </p>
        <p className={`text-xs ${muted}`}>
          {routing.updated_at ? (
            <>
              Last saved {formatIST(routing.updated_at)}
              {routing.updated_by ? <> by <span className="font-mono">{routing.updated_by}</span></> : null}
            </>
          ) : (
            'Never saved. Every category uses AtomPay.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {PAYMENT_CATEGORIES.map((category) => (
          <PaymentLinkRow
            key={category}
            category={category}
            value={draft[category]}
            saved={initial[category]}
            errors={errors[category]}
            dark={dark}
            disabled={disabled}
            onChange={(value) => change(category, value)}
          />
        ))}
      </div>

      {canEdit && (
        <div
          className={`sticky bottom-0 z-10 flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl border shadow-lg ${
            dark ? 'bg-gray-800/95 border-violet-500/30' : 'bg-white/95 border-violet-200'
          }`}
        >
          <span className={`text-xs ${dirty ? 'text-violet-500 font-semibold' : muted}`}>
            {dirty ? 'You have unsaved changes. Saving replaces the links for every category.' : 'All changes saved.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={() => setDraft(initial)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              <FiRotateCcw size={14} /> Discard
            </button>
            <button type="button" disabled={!dirty || saving} onClick={save} className={festPrimaryButton}>
              {saving ? <FiRefreshCw className="animate-spin" size={16} /> : <FiCheck size={16} />}
              {saving ? 'Saving…' : 'Save payment links'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
