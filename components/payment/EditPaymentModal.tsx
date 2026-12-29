'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { adminUpdatePayment } from '@/lib/paymentService';
import { PAYMENT_PURPOSES } from '@/lib/paymentLabels';
import { errorText } from '@/lib/format';
import type { AdminUpdatePaymentPayload, PaymentDetail, PaymentPurpose, PaymentRecord, PaymentStatus } from '@/types/payment';
import { words } from '@/components/ui/Badge';
import Dialog from '@/components/ui/Dialog';
import { control, hint, label, primary, secondary } from '@/components/ui/styles';

const STATUSES: PaymentStatus[] = ['PAID', 'PENDING', 'UNPAID', 'FAILED', 'CANCELLED'];

interface Props { payment: PaymentRecord | PaymentDetail; onClose: () => void; onSaved: () => void }

/** Sends only the changed fields. A cleared text field is sent empty, so it is really cleared. */
export default function EditPaymentModal({ payment, onClose, onSaved }: Props) {
  const [initial] = useState(() => ({
    payment_status: payment.payment_status as string,
    domain: payment.domain as string,
    amount: String(payment.amount ?? ''),
    amount_paid: String(payment.amount_paid ?? ''),
    payment_mode: payment.payment_mode || '',
    bank_name: payment.bank_name || '',
    atom_txn_id: payment.atom_txn_id || '',
    bank_txn_id: payment.bank_txn_id || '',
    failure_reason: payment.failure_reason || '',
  }));
  const [form, setForm] = useState(initial);
  const [sync, setSync] = useState(true);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const set = (name: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((previous) => ({ ...previous, [name]: event.target.value }));
  const changed = (Object.keys(form) as (keyof typeof form)[]).filter((name) => form[name].trim() !== initial[name]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: AdminUpdatePaymentPayload = { sync_registration: sync };
    for (const name of changed) {
      const value = form[name].trim();
      if (name === 'amount' || name === 'amount_paid') {
        const amount = Number(value);
        if (value === '' || !Number.isFinite(amount) || amount < 0) { setProblem('Amounts must be numbers, 0 or more.'); return; }
        payload[name] = amount;
      } else if (name === 'payment_status') payload.payment_status = value as PaymentStatus;
      else if (name === 'domain') payload.domain = value as PaymentPurpose;
      else payload[name] = value;
    }
    setSaving(true);
    setProblem('');
    try {
      const res = await adminUpdatePayment(payment.paymentId, payload);
      toast.success(res.message || 'Payment saved.');
      onSaved();
    } catch (error) {
      setProblem(errorText(error, 'The payment could not be saved.'));
      setSaving(false);
    }
  };

  const input = (name: keyof typeof form, title: string, mono = false) => (
    <div><label className={label} htmlFor={`ep-${name}`}>{title}</label><input id={`ep-${name}`} value={form[name]} onChange={set(name)} className={`${control} w-full ${mono ? 'font-mono' : ''}`} /></div>
  );
  const money = (name: 'amount' | 'amount_paid', title: string) => (
    <div><label className={`${label} ${initial[name] ? 'needed' : ''}`} htmlFor={`ep-${name}`}>{title}</label><input id={`ep-${name}`} type="number" aria-required={Boolean(initial[name])} min="0" step="any" inputMode="decimal" value={form[name]} onChange={set(name)} className={`${control} w-full`} /></div>
  );

  return (
    <Dialog
      title="Edit payment"
      description={<span className="break-all font-mono text-xs">{payment.paymentId}</span>}
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" className={secondary} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="edit-payment" className={primary} disabled={saving || changed.length === 0}>{saving ? 'Saving' : 'Save'}</button>
        </>
      }
    >
      <form id="edit-payment" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {problem && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300 sm:col-span-2">{problem}</p>}
        <div><label className={label} htmlFor="ep-status">Status</label><select id="ep-status" value={form.payment_status} onChange={set('payment_status')} className={`${control} w-full`}>{STATUSES.map((value) => <option key={value} value={value}>{words(value)}</option>)}</select></div>
        <div><label className={label} htmlFor="ep-domain">For</label><select id="ep-domain" value={form.domain} onChange={set('domain')} className={`${control} w-full`}>{PAYMENT_PURPOSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
        {money('amount', 'Amount (₹)')}
        {money('amount_paid', 'Amount paid (₹)')}
        {input('payment_mode', 'Payment method')}
        {input('bank_name', 'Bank')}
        {input('atom_txn_id', 'Gateway transaction ID', true)}
        {input('bank_txn_id', 'Bank transaction ID', true)}
        <div className="sm:col-span-2"><label className={label} htmlFor="ep-reason">Reason it failed</label><input id="ep-reason" value={form.failure_reason} onChange={set('failure_reason')} className={`${control} w-full`} /></div>
        <label className="flex items-start gap-2.5 text-sm sm:col-span-2">
          <input type="checkbox" checked={sync} onChange={(event) => setSync(event.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
          <span>Update the registration too<span className={`${hint} block`}>The event registration or team gets the same payment status.</span></span>
        </label>
      </form>
    </Dialog>
  );
}
