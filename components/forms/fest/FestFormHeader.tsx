'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck, FiCopy, FiExternalLink, FiShare2, FiUser } from 'react-icons/fi';
import type { CustomFormDetail } from '@/types/forms';
import type { Event } from '@/types/events';
import { PASS_TIER_LABELS } from '@/lib/festConstants';
import { formatINR, formatIST, isPast } from '@/lib/festFormat';
import { FormTypePill, StatusPill } from '@/components/fest/StatusPill';
import { getPublicFormUrl } from '@/components/forms/ShareFormModal';

interface FestFormHeaderProps {
  form: CustomFormDetail;
  event: Event | null;
  dark: boolean;
  canManage: boolean;
  onToggleActive: () => void;
  onShare: () => void;
}

function Fact({ label, value, dark }: { label: string; value: React.ReactNode; dark: boolean }) {
  return (
    <div className="min-w-0">
      <span className={`text-xs block ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</span>
      <span className="font-semibold text-sm break-words">{value}</span>
    </div>
  );
}

export default function FestFormHeader({ form, event, dark, canManage, onToggleActive, onShare }: FestFormHeaderProps) {
  const [copied, setCopied] = useState(false);
  const url = getPublicFormUrl(form.form_id);
  const capacity = Number(form.max_capacity) || 1;
  const uses = Number(form.current_uses) || 0;
  const pct = Math.min(100, Math.round((uses / capacity) * 100));
  const tiers = form.allowed_pass_tiers?.length ? form.allowed_pass_tiers.map((tier) => PASS_TIER_LABELS[tier]).join(', ') : 'All passes';

  const copy = () => {
    void navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Form link copied');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link href="/admin/forms" className={`inline-flex items-center gap-2 text-sm font-semibold ${dark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}>
          <FiArrowLeft size={16} /> Back to forms
        </Link>
        <div className="flex items-center flex-wrap gap-2.5">
          <button
            type="button"
            disabled={!canManage}
            onClick={onToggleActive}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
              form.is_active ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25' : 'bg-rose-500/15 border-rose-500/30 text-rose-400 hover:bg-rose-500/25'
            }`}
            title={canManage ? 'Toggle form status' : 'Only admins can change the status'}
          >
            <span className={`w-2 h-2 rounded-full ${form.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
            {form.is_active ? 'Active' : 'Inactive'}
          </button>
          <button type="button" onClick={onShare} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 cursor-pointer">
            <FiShare2 size={14} /> Share link
          </button>
          <button
            type="button"
            onClick={copy}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              copied ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : dark ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200' : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
            }`}
          >
            {copied ? <FiCheck size={14} /> : <FiCopy size={14} />} {copied ? 'Copied' : 'Copy link'}
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            title="Open public form"
            className={`p-2.5 rounded-xl border ${dark ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-300' : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'}`}
          >
            <FiExternalLink size={15} />
          </a>
        </div>
      </div>

      <div className={`p-6 rounded-2xl border shadow-sm ${dark ? 'bg-gray-800/80 border-gray-700/60' : 'bg-white border-gray-200'}`}>
        <div className="flex flex-col lg:flex-row justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <FormTypePill type={form.form_type} />
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">{form.title || form.form_id}</h1>
              {form.is_prepaid && <StatusPill tone="violet" label="Prepaid" />}
              {form.allow_pay_later && <StatusPill tone="sky" label="Pay later" />}
              {form.require_aadhar && <StatusPill tone="amber" label="Aadhaar required" />}
              {form.expires_at && isPast(form.expires_at) && <StatusPill tone="rose" label="Expired" />}
            </div>
            {form.description && <p className={`mt-2 text-sm ${dark ? 'text-gray-300' : 'text-gray-600'}`}>{form.description}</p>}
            <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-6 pt-4 border-t text-sm ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
              <Fact dark={dark} label="Leader" value={
                <span className="inline-flex items-center gap-1">
                  <FiUser size={12} />
                  {form.leader_email || 'Anyone with the link'}
                  {form.leader_user_id ? <span className="text-emerald-500 text-xs">(signed up)</span> : <span className="text-gray-400 text-xs">(not yet)</span>}
                </span>
              } />
              {form.form_type === 'GROUP' && <Fact dark={dark} label="Event" value={<span className="text-amber-500">{event?.name || form.event_id}</span>} />}
              {form.form_type === 'GROUP' && <Fact dark={dark} label="Event fee / member" value={formatINR(form.total_amount)} />}
              <Fact dark={dark} label="Target college" value={form.target_college || 'All colleges'} />
              <Fact dark={dark} label="Passes allowed" value={tiers} />
              <Fact dark={dark} label="Accommodation" value={(form.form_type === 'CONTINGENT' ? form.allow_accommodation !== false : Boolean(form.allow_accommodation)) ? 'Allowed' : 'Not offered'} />
              {form.allow_pay_later && <Fact dark={dark} label="Payment due" value={formatIST(form.payment_due_at, 'No due date')} />}
              <Fact dark={dark} label="Expires" value={formatIST(form.expires_at, 'Never')} />
              {form.transaction_id && <Fact dark={dark} label="Transaction ID" value={<span className="font-mono text-xs text-amber-400">{form.transaction_id}</span>} />}
            </div>
          </div>

          <div className="lg:w-72 p-4 rounded-xl border bg-gradient-to-br from-amber-500/5 to-violet-500/5 border-amber-500/20 self-start w-full">
            <div className="flex justify-between text-xs font-semibold uppercase tracking-wider mb-2">
              <span>Seats used</span>
              <span className={pct >= 100 ? 'text-rose-500' : 'text-amber-500'}>{pct}%</span>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold">{uses}</span>
              <span className={`text-sm ${dark ? 'text-gray-400' : 'text-gray-500'}`}>/ {capacity} members</span>
            </div>
            <div className={`h-2.5 rounded-full overflow-hidden ${dark ? 'bg-gray-700' : 'bg-gray-200'}`}>
              <div className={`h-full transition-all ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
            </div>
            <p className={`text-[11px] mt-2 font-mono truncate ${dark ? 'text-gray-400' : 'text-gray-500'}`} title={form.form_id}>{form.form_id}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
