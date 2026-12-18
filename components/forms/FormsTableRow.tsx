'use client';

import React from 'react';
import { FiArrowRight, FiCheck, FiCopy, FiShare2, FiUser } from 'react-icons/fi';
import type { CustomFormSummary } from '@/types/forms';
import { FormTypePill } from '@/components/fest/StatusPill';

interface FormsTableRowProps {
  form: CustomFormSummary;
  dark: boolean;
  copied: boolean;
  onOpen: (form: CustomFormSummary) => void;
  onToggleActive: (form: CustomFormSummary) => void;
  onCopy: (form: CustomFormSummary) => void;
  onShare: (form: CustomFormSummary) => void;
}

function FeeCell({ form, dark }: { form: CustomFormSummary; dark: boolean }) {
  const type = form.form_type || 'EVENT';
  return (
    <>
      {type === 'CONTINGENT' ? (
        <div className="font-semibold text-sm">Passes only</div>
      ) : (
        <div className="font-semibold">
          ₹{form.total_amount}{' '}
          <span className="text-[11px] font-normal text-gray-400">{type === 'GROUP' ? '/ member + pass' : '/ person'}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-1 mt-1">
        {form.is_prepaid ? (
          <span className="text-[11px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">Prepaid</span>
        ) : (
          <span className="text-[11px] font-medium text-gray-400">Direct pay</span>
        )}
        {form.allow_pay_later && <span className="text-[11px] font-bold text-sky-500 bg-sky-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">Pay later</span>}
        {form.require_aadhar && <span className="text-[11px] font-bold text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">Aadhaar</span>}
        {type !== 'EVENT' && form.payment_link && (
          <span title={`Payers are sent to ${form.payment_link}`} className="text-[11px] font-bold text-sky-500 bg-sky-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">
            Razorpay link
          </span>
        )}
      </div>
      {form.transaction_id && (
        <span
          className={`mt-1 inline-block text-[10px] font-mono truncate max-w-[140px] px-1.5 py-0.5 rounded ${dark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'}`}
          title={`Transaction ID: ${form.transaction_id}`}
        >
          Tx: {form.transaction_id}
        </span>
      )}
    </>
  );
}

export default function FormsTableRow({ form, dark, copied, onOpen, onToggleActive, onCopy, onShare }: FormsTableRowProps) {
  const capacity = Number(form.max_capacity) || 1;
  const uses = Number(form.current_uses) || 0;
  const pct = Math.min(100, Math.round((uses / capacity) * 100));
  const type = form.form_type || 'EVENT';

  return (
    <tr onClick={() => onOpen(form)} className={`cursor-pointer transition-colors group ${dark ? 'hover:bg-gray-700/30' : 'hover:bg-gray-50'}`}>
      <td className="py-4 px-4">
        <div className="flex items-center gap-2 flex-wrap">
          <FormTypePill type={type} />
          <span className="font-semibold text-base group-hover:text-amber-500 transition-colors">{form.title || form.event_name}</span>
        </div>
        <div className={`text-xs mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
          <span className="font-mono">ID: {form.form_id}</span>
          {type !== 'CONTINGENT' && form.event_name && (
            <>
              <span>•</span>
              <span className="text-amber-500 font-medium">{form.event_name}</span>
            </>
          )}
        </div>
        {type !== 'EVENT' && (
          <div className={`text-[11px] mt-1 flex items-center gap-1 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
            <FiUser size={11} />
            {form.leader_email ? <span className="font-medium">{form.leader_email}</span> : <span className="italic">Any leader can sign up</span>}
          </div>
        )}
      </td>

      <td className="py-4 px-4">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${dark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
          {form.target_college || 'All Colleges'}
        </span>
      </td>

      <td className="py-4 px-4">
        <div className="w-36">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold">{uses} / {capacity}</span>
            <span className={pct >= 100 ? 'text-rose-500 font-bold' : pct >= 80 ? 'text-amber-500 font-medium' : 'text-gray-400'}>{pct}%</span>
          </div>
          <div className={`h-2 rounded-full overflow-hidden ${dark ? 'bg-gray-700' : 'bg-gray-200'}`}>
            <div
              className={`h-full transition-all duration-300 ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </td>

      <td className="py-4 px-4">
        <FeeCell form={form} dark={dark} />
      </td>

      <td className="py-4 px-4">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggleActive(form);
          }}
          title={`Click to mark ${form.is_active ? 'inactive' : 'active'}`}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
            form.is_active
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${form.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
          {form.is_active ? 'Active' : 'Inactive'}
        </button>
      </td>

      <td className="py-4 px-4 text-right">
        <div className="flex items-center justify-end gap-2" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            onClick={() => onCopy(form)}
            title="Copy registration link"
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : dark
                ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-300 hover:text-white'
                : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
            }`}
          >
            {copied ? <FiCheck size={16} className="text-emerald-400" /> : <FiCopy size={16} />}
          </button>
          <button
            type="button"
            onClick={() => onShare(form)}
            title="Share registration link"
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              dark ? 'bg-gray-800 border-gray-700 hover:bg-amber-500/20 hover:border-amber-500/30 text-amber-400' : 'bg-white border-gray-200 hover:bg-amber-50 hover:border-amber-200 text-amber-600'
            }`}
          >
            <FiShare2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => onOpen(form)}
            title="Open form"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border font-semibold text-xs transition-all cursor-pointer ${
              dark ? 'bg-blue-600/15 border-blue-500/30 hover:bg-blue-600/25 text-blue-400' : 'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-700'
            }`}
          >
            <span>Manage</span>
            <FiArrowRight size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
