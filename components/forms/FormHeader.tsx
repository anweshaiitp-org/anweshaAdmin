'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiExternalLink, FiPower, FiShare2 } from 'react-icons/fi';
import type { Event } from '@/types/events';
import type { CustomFormDetail } from '@/types/forms';
import { useAccess } from '@/context/AccessContext';
import { dayTime, errorText, rupees } from '@/lib/format';
import { isPast } from '@/lib/festFormat';
import { updateForm } from '@/lib/formService';
import { FormTypePill } from '@/components/fest/StatusPill';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import Details, { CopyButton, type DetailItem } from '@/components/ui/Details';
import IconButton from '@/components/ui/IconButton';
import Meter from '@/components/ui/Meter';
import PageHeader from '@/components/ui/PageHeader';
import { card } from '@/components/ui/styles';
import { getPublicFormUrl } from './formLink';
import { groupShare } from './groupShare';
import ShareFormModal from './ShareFormModal';

interface Props {
  form: CustomFormDetail;
  event: Event | null;
  onChange: (form: CustomFormDetail) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

/** Name, state and main facts of a form of any type. */
export default function FormHeader({ form, event, onChange, onRefresh, refreshing }: Props) {
  const { can } = useAccess();
  const mayEdit = can('forms:manage');
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const type = form.form_type || 'EVENT';
  const url = getPublicFormUrl(form.form_id);
  const prepaid = type === 'GROUP' && Boolean(form.prepaid_amount);
  const share = type === 'GROUP' ? groupShare(form) : null;

  const toggle = async () => {
    setBusy(true);
    try {
      const { form: saved } = await updateForm(form.form_id, { is_active: !form.is_active });
      onChange(saved);
      toast.success(saved.is_active ? 'Form opened.' : 'Form closed.');
    } catch (error) {
      toast.error(errorText(error, 'The form could not be changed.'));
    } finally {
      setBusy(false);
    }
  };

  const facts: DetailItem[] = [
    { label: 'Event', value: event?.name || form.event_id, hidden: type === 'CONTINGENT' },
    { label: 'College', value: form.target_college || 'All colleges' },
    { label: 'Fee for each person', value: rupees(form.total_amount), hidden: type !== 'EVENT' },
    { label: 'Leader', value: <>{form.leader_name || form.leader_email || 'Anyone with the link'} <Badge tone={form.leader_user_id ? 'good' : 'wait'}>{form.leader_user_id ? 'Signed up' : 'Not signed up'}</Badge></>, hidden: type !== 'CONTINGENT' },
    { label: 'Leader email', value: form.leader_email, copy: form.leader_email, hidden: type !== 'CONTINGENT' || !form.leader_email },
    { label: 'Paid in advance', value: `${rupees(form.prepaid_amount)}, ${rupees(Math.max(0, (form.prepaid_amount || 0) - (form.prepaid_used || 0)))} left`, hidden: !prepaid },
    { label: 'Next share', value: share && `${rupees(share.amount)} each for ${share.places} free ${share.places === 1 ? 'place' : 'places'}`, hidden: !share },
    { label: 'Payment due', value: dayTime(form.payment_due_at, 'No date set'), hidden: type !== 'CONTINGENT' },
    { label: 'Registration closes', value: dayTime(form.expires_at, 'No closing date') },
    { label: 'Transaction ID', value: form.transaction_id, copy: form.transaction_id, hidden: !form.transaction_id },
    { label: 'Link', value: <span className="truncate font-mono text-xs">{url}</span>, copy: url, wide: true },
  ];

  return (
    <>
      <div className="flex items-start gap-2">
        <BackLink parent="/admin/forms" label="Back to forms" />
        <div className="min-w-0 flex-1">
          <PageHeader
            title={form.title || event?.name || form.form_id}
            description={form.description}
            onRefresh={onRefresh}
            refreshing={refreshing}
            actions={
              <>
                <IconButton icon={FiExternalLink} label="Open the form" external href={url} />
                {mayEdit && <IconButton icon={FiPower} label={form.is_active ? 'Close form' : 'Open for registration'} onClick={() => void toggle()} disabled={busy} />}
                <IconButton icon={FiShare2} label="Share" tone="primary" showLabel onClick={() => setSharing(true)} />
              </>
            }
          />
        </div>
      </div>

      <section className={`${card} space-y-4 p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={form.is_active ? 'good' : 'neutral'}>{form.is_active ? 'Open' : 'Closed'}</Badge>
            {form.expires_at && isPast(form.expires_at) && <Badge tone="bad">Expired</Badge>}
            <FormTypePill type={type} />
            {type === 'GROUP' && !prepaid && <Badge tone="bad">Amount paid is missing</Badge>}
            {(type === 'GROUP' ? prepaid : form.is_prepaid) && <Badge tone="good">Prepaid</Badge>}
            {form.allow_pay_later && <Badge>Pay later</Badge>}
            {type !== 'EVENT' && (type === 'CONTINGENT' || form.allow_accommodation) && <Badge>Stay possible</Badge>}
            <span className="inline-flex items-center font-mono text-xs text-ink-3">{form.form_id}<CopyButton value={form.form_id} label="Copy form ID" /></span>
          </div>
          <Meter used={Number(form.current_uses) || 0} total={Number(form.max_capacity) || 0} label="Seats" />
        </div>
        <Details items={facts} />
      </section>
      {sharing && <ShareFormModal form={form} onClose={() => setSharing(false)} />}
    </>
  );
}
