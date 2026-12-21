'use client';

import React, { useId } from 'react';
import { FiAlertTriangle, FiExternalLink } from 'react-icons/fi';
import type { PaymentCategory } from '@/types/externalPayments';
import { PAYMENT_CATEGORY_HINTS, PAYMENT_CATEGORY_LABELS, PAYMENT_INSTRUCTIONS_LIMIT, PAYMENT_LINK_PLACEHOLDER } from '@/lib/paymentLinks';
import { StatusPill } from '../StatusPill';
import { festCard, festGhostButton, festInput, festLabel, festMuted } from '../styles';
import { usesExternalLink, type CategoryDraft, type CategoryErrors } from './paymentLinksDraft';

interface PaymentLinkRowProps {
  category: PaymentCategory;
  value: CategoryDraft;
  saved: CategoryDraft;
  errors?: CategoryErrors;
  dark: boolean;
  disabled: boolean;
  onChange: (value: CategoryDraft) => void;
}

export function RouteIndicator({ external }: { external: boolean }) {
  return external ? (
    <StatusPill tone="sky" label="Uses Razorpay link" title="Payers are sent to the Razorpay page and an admin verifies the payment" />
  ) : (
    <StatusPill tone="gray" label="Uses AtomPay" title="Payers pay through the AtomPay gateway" />
  );
}

export default function PaymentLinkRow({ category, value, saved, errors, dark, disabled, onChange }: PaymentLinkRowProps) {
  const id = useId();
  const muted = festMuted(dark);
  const external = usesExternalLink(value);
  const changed = value.url.trim() !== saved.url.trim() || value.instructions.trim() !== saved.instructions.trim();
  const canOpen = external && !errors?.url;
  const strayInstructions = !external && value.instructions.trim() !== '';
  const instructionsLength = value.instructions.trim().length;

  return (
    <section className={`p-4 md:p-5 space-y-4 ${festCard(dark)}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold">{PAYMENT_CATEGORY_LABELS[category]}</h3>
          <p className={`text-xs mt-0.5 ${muted}`}>{PAYMENT_CATEGORY_HINTS[category]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {changed && <StatusPill tone="amber" label="Unsaved" />}
          <RouteIndicator external={external} />
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-url`} className={festLabel}>Razorpay page link</label>
        <div className="flex items-center gap-2">
          <input
            id={`${id}-url`}
            type="url"
            inputMode="url"
            value={value.url}
            disabled={disabled}
            onChange={(event) => onChange({ ...value, url: event.target.value })}
            placeholder={PAYMENT_LINK_PLACEHOLDER}
            className={`${festInput(dark, { invalid: Boolean(errors?.url) })} font-mono text-xs`}
          />
          {canOpen && (
            <a href={value.url.trim()} target="_blank" rel="noopener noreferrer" title="Open the payment page" className={`${festGhostButton(dark)} shrink-0`}>
              <FiExternalLink size={14} /> Open
            </a>
          )}
        </div>
        {errors?.url ? (
          <p className="text-xs font-semibold text-rose-500 mt-1">{errors.url}</p>
        ) : (
          <p className={`text-[11px] mt-1 ${muted}`}>Leave empty to keep AtomPay for this category.</p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-instructions`} className={festLabel}>Instructions for the payer (optional)</label>
        <textarea
          id={`${id}-instructions`}
          rows={2}
          maxLength={PAYMENT_INSTRUCTIONS_LIMIT}
          value={value.instructions}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, instructions: event.target.value })}
          placeholder="e.g. Enter your Anwesha ID in the notes field on the Razorpay page."
          className={festInput(dark, { invalid: Boolean(errors?.instructions) })}
        />
        <div className="flex items-start justify-between gap-3 mt-1">
          {errors?.instructions ? (
            <p className="text-xs font-semibold text-rose-500">{errors.instructions}</p>
          ) : strayInstructions ? (
            <p className="flex items-start gap-1.5 text-[11px] font-medium text-amber-500">
              <FiAlertTriangle size={12} className="mt-0.5 shrink-0" /> Instructions are only shown with a link. They are dropped on save while the link is empty.
            </p>
          ) : (
            <p className={`text-[11px] ${muted}`}>Shown to the payer on the payment page.</p>
          )}
          <span className={`text-[11px] tabular-nums shrink-0 ${instructionsLength > PAYMENT_INSTRUCTIONS_LIMIT ? 'text-rose-500 font-semibold' : muted}`}>
            {instructionsLength}/{PAYMENT_INSTRUCTIONS_LIMIT}
          </span>
        </div>
      </div>
    </section>
  );
}
