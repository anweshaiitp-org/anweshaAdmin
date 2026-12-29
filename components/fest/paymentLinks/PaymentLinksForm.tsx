'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { PaymentCategory, PaymentRouting } from '@/types/externalPayments';
import { savePaymentRouting } from '@/lib/festService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import { PAYMENT_CATEGORIES } from '@/lib/paymentLinks';
import { festMuted } from '../styles';
import SaveBar from '@/components/ui/SaveBar';
import PaymentLinkRow from './PaymentLinkRow';
import { toDraft, toPayload, usesExternalLink, validateDraft, type CategoryDraft, type PaymentLinksDraft } from './paymentLinksDraft';

interface PaymentLinksFormProps {
  routing: PaymentRouting;
  dark: boolean;
  canEdit: boolean;
  onSaved: (routing: PaymentRouting) => void;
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
      toast.error('Correct the marked links.');
      return;
    }
    setSaving(true);
    try {
      const res = await savePaymentRouting(toPayload(draft));
      onSaved(res.routing);
      setDraft(toDraft(res.routing));
      toast.success('Payment links saved.');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save payment links'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm text-ink-2">
        A link on a workshop, event or form is used first, then the link of its category here. Without a link, people pay with AtomPay.
        With a link, they enter their payment ID and an admin confirms it under Verify payments.
        {!canEdit && ' Only Super Admins can change these links.'}
      </p>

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

      <SaveBar shown={canEdit && dirty} busy={saving} onDiscard={() => setDraft(initial)} onSave={() => void save()} />
    </div>
  );
}
