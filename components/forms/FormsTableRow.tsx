import React from 'react';
import Link from 'next/link';
import { FiPower, FiShare2 } from 'react-icons/fi';
import type { CustomFormSummary } from '@/types/forms';
import { rupees } from '@/lib/format';
import { FormTypePill } from '@/components/fest/StatusPill';
import Badge from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import Meter from '@/components/ui/Meter';
import { td } from '@/components/ui/styles';
import { getPublicFormUrl } from './formLink';

interface FormsTableRowProps {
  form: CustomFormSummary;
  mayEdit: boolean;
  onToggleActive: (form: CustomFormSummary) => void;
  onShare: (form: CustomFormSummary) => void;
}

function Fee({ form }: { form: CustomFormSummary }) {
  const type = form.form_type || 'EVENT';
  return (
    <>
      <span className="block font-medium">{type === 'CONTINGENT' ? 'Passes only' : rupees(form.total_amount)}{type !== 'CONTINGENT' && <span className="text-xs font-normal text-ink-3"> {type === 'GROUP' ? 'a member, plus pass' : 'a person'}</span>}</span>
      <span className="mt-1 flex flex-wrap gap-1">
        {form.is_prepaid && <Badge tone="good" tip={form.transaction_id ? `Transaction ${form.transaction_id}` : undefined}>Prepaid</Badge>}
        {form.allow_pay_later && <Badge>Pay later</Badge>}
        {form.require_aadhar && <Badge>Aadhaar needed</Badge>}
        {type !== 'EVENT' && form.payment_link && <Badge tip={`Payers are sent to ${form.payment_link}`}>Payment link</Badge>}
      </span>
    </>
  );
}

export default function FormsTableRow({ form, mayEdit, onToggleActive, onShare }: FormsTableRowProps) {
  const type = form.form_type || 'EVENT';
  return (
    <tr className="relative hover:bg-surface-2/60">
      <td className={td}>
        <Link href={`/admin/forms/${form.form_id}`} className="font-semibold after:absolute after:inset-0 hover:text-accent-ink">{form.title || form.event_name || form.form_id}</Link>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
          <FormTypePill type={type} />
          {type !== 'CONTINGENT' && form.event_name && form.event_name !== form.title && <span>{form.event_name}</span>}
          {type !== 'EVENT' && <span>{form.leader_email || 'Any leader can sign up'}</span>}
        </span>
      </td>
      <td className={td}>{form.target_college || 'All colleges'}</td>
      <td className={td}><Meter used={Number(form.current_uses) || 0} total={Number(form.max_capacity) || 0} label="Seats" /></td>
      <td className={td}><Fee form={form} /></td>
      <td className={td}><Badge tone={form.is_active ? 'good' : 'neutral'}>{form.is_active ? 'Open' : 'Closed'}</Badge></td>
      <td className={td}>
        <div className="relative z-10 flex items-center justify-end gap-0.5">
          <CopyButton value={getPublicFormUrl(form.form_id)} label="Copy link" />
          <IconButton icon={FiShare2} label="Share" tone="plain" onClick={() => onShare(form)} />
          {mayEdit && <IconButton icon={FiPower} label={form.is_active ? 'Close form' : 'Open form'} tone="plain" onClick={() => onToggleActive(form)} />}
        </div>
      </td>
    </tr>
  );
}
